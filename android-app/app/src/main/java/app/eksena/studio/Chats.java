package app.eksena.studio;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.Icon;
import android.os.Handler;
import android.os.Looper;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * The talks with the AI, kept on this phone in the form the pages use: { id, at, name, turns: [{ who, text, cards, next }] }. Without internet a question waits (waits: true), gets what the app itself can give, and is sent
 * to the AI as soon as there is internet, also when the app is closed (AskJob). Everything here happens on the thread of the screen; only the network and the disk have their own.
 */
final class Chats {
    interface Ear { void changed(String id); }
    static final int MOST = 40; private static final int JOB = 7, NOTE = 3; private static Chats one;
    private final Context context; private final File file; private final Handler ui = new Handler(Looper.getMainLooper()); private final ExecutorService net = Work.of(2), disk = Work.of(1); private final List<JSONObject> list = new ArrayList<>(); private JSONArray stars = new JSONArray(); private final Map<String, Integer> busy = new HashMap<>(); private final List<Ear> ears = new ArrayList<>(); private int count = 0; private String niche = ""; private boolean imported = false;
    String open = null; // the talk on the screen: nobody is told about an answer there

    static synchronized Chats of(Context c) { if (one == null) one = new Chats(c.getApplicationContext()); return one; }
    static synchronized void forget() { one = null; }
    private Chats(Context c) { context = c; file = new File(c.getFilesDir(), "chats.json"); try { JSONObject o = new JSONObject(new String(Files.readAllBytes(file.toPath()), StandardCharsets.UTF_8)); fill(o.optJSONArray("chats")); stars = o.optJSONArray("stars") == null ? stars : o.optJSONArray("stars"); niche = o.optString("niche"); imported = o.optBoolean("imported"); } catch (IOException | JSONException e) { /* the first time */ } }
    private int fill(JSONArray a) { int n = 0; for (int i = 0; a != null && i < a.length() && list.size() < MOST; i++) { JSONObject c = a.optJSONObject(i); if (c == null || c.optString("id").isEmpty() || c.optJSONArray("turns") == null || c.optJSONArray("turns").length() == 0 || get(c.optString("id")) != null) continue; list.add(c); n++; } return n; }
    private void keep() {
        try { list.sort((a, b) -> Long.compare(b.optLong("at"), a.optLong("at"))); while (list.size() > MOST) list.remove(list.size() - 1); JSONArray a = new JSONArray(); for (JSONObject c : list) a.put(c); byte[] out = new JSONObject().put("chats", a).put("stars", stars).put("niche", niche).put("imported", imported).toString().getBytes(StandardCharsets.UTF_8);
            disk.execute(() -> { File next = new File(file.getPath() + ".new"); try (FileOutputStream o = new FileOutputStream(next)) { o.write(out); o.getFD().sync(); } catch (IOException e) { next.delete(); return; } next.renameTo(file); }); } catch (JSONException e) { throw new IllegalStateException(e); }
    }
    void settle() { try { disk.submit(() -> { }).get(); } catch (Exception e) { Thread.currentThread().interrupt(); } }

    List<JSONObject> all() { return new ArrayList<>(list); }
    JSONObject get(String id) { for (JSONObject c : list) if (c.optString("id").equals(id)) return c; return null; }
    void remove(String id) { list.removeIf((c) -> c.optString("id").equals(id)); busy.remove(id); keep(); told(id); }
    void rename(String id, String name) { JSONObject c = get(id); if (c == null || name.trim().isEmpty()) return; set(c, "name", cut(name.trim(), 60)); keep(); told(id); }
    void hear(Ear e) { ears.add(e); }
    void leave(Ear e) { ears.remove(e); }
    private void told(String id) { for (Ear e : new ArrayList<>(ears)) e.changed(id); }
    boolean busy(String id) { return busy.containsKey(id); }
    int waiting() { int n = 0; for (JSONObject c : list) if (c.optBoolean("waits")) n++; return n; }
    void niche(String words) { if (words.equals(niche)) return; niche = cut(words, 200); keep(); }
    boolean imported() { return imported; }
    /** The talks of the pages, once: from before this screen was native. */
    int take(JSONArray chats, JSONArray kept) { if (imported) return 0; imported = true; int n = fill(chats); for (int i = 0; kept != null && i < kept.length(); i++) if (kept.optJSONObject(i) != null) stars.put(kept.optJSONObject(i)); keep(); if (n > 0) told(""); return n; }

    JSONArray stars() { return stars; }
    private static boolean same(JSONObject a, JSONObject b) { return a.optString("title").equals(b.optString("title")) && a.optString("text").equals(b.optString("text")); }
    boolean starred(JSONObject card) { for (int i = 0; i < stars.length(); i++) if (same(stars.optJSONObject(i), card)) return true; return false; }
    void star(JSONObject card) { for (int i = 0; i < stars.length(); i++) if (same(stars.optJSONObject(i), card)) { stars.remove(i); keep(); return; } JSONArray next = new JSONArray(); JSONObject mine = new JSONObject(); for (String k : new String[] { "kind", "title", "text" }) set(mine, k, card.optString(k)); next.put(mine); for (int i = 0; i < stars.length() && i < 199; i++) next.put(stars.opt(i)); stars = next; keep(); }
    void edited(String id) { keep(); told(id); }

    static JSONObject set(JSONObject o, String key, Object value) { try { return o.put(key, value); } catch (JSONException e) { throw new IllegalStateException(e); } }
    private static String cut(String s, int n) { return s.length() > n ? s.substring(0, n) : s; }
    private static JSONObject last(JSONObject chat) { JSONArray t = chat.optJSONArray("turns"); return t == null || t.length() == 0 ? null : t.optJSONObject(t.length() - 1); }

    /* ---------- asking ---------- */

    /** Puts a question in a talk (id null: a new one) and asks it. Returns the id. */
    String say(String id, String text) {
        text = cut(text.trim(), 3800); JSONObject c = id == null ? null : get(id); if (c == null) { c = new JSONObject(); set(c, "id", String.valueOf(System.currentTimeMillis()) + (count += 1)); set(c, "name", cut(text.replaceAll("\\s+", " "), 60)); set(c, "turns", new JSONArray()); list.add(0, c); }
        c.optJSONArray("turns").put(set(set(new JSONObject(), "who", "me"), "text", text)); set(c, "at", System.currentTimeMillis()); c.remove("failed"); String mine = c.optString("id"); ask(mine); return mine;
    }
    /** The last question once more: after a failure, or for another answer. */
    void again(String id) { JSONObject c = get(id); if (c == null || busy(id)) return; JSONArray t = c.optJSONArray("turns"); while (t.length() > 1 && "ai".equals(t.optJSONObject(t.length() - 1).optString("who"))) t.remove(t.length() - 1); c.remove("failed"); ask(id); }
    interface Opened { void now(String wrong); }
    private long device = 0;
    /** Until when the server knows this phone by the password of the editor; the pages want to know it too. */
    long device() { return device; }
    void unlock(String password, Opened then) { net.execute(() -> { String wrong = null; long until = 0; try { until = Server.key.open(password); if (until == 0) wrong = "Hindi nabuksan. Subukan ulit."; } catch (IOException e) { wrong = "Hindi maabot ang server. I-check ang internet."; } catch (Server.No e) { wrong = e.getMessage(); } String w = wrong; long u = until; ui.post(() -> { if (w == null) device = u; then.now(w); }); }); }
    void stop(String id) { if (busy.remove(id) == null) return; JSONObject c = get(id); if (c != null) { set(c, "failed", "Itinigil mo ang pagsusulat."); c.remove("waits"); } keep(); told(id); }
    /** What was asked without internet does not have to go to the AI any more. */
    void drop(String id) { JSONObject c = get(id); if (c == null) return; c.remove("waits"); keep(); told(id); }

    private void ask(String id) {
        JSONObject c = get(id); if (c == null || busy(id)) return; if (!Net.of(context).online()) { later(c); return; }
        send(c, () -> { });
    }
    /** What is popular now comes from another part of the server than the answers of the AI. */
    static final String TREND = "Ano ang uso ngayon?";
    private void send(JSONObject c, Runnable before) {
        String id = c.optString("id"); int mine = count += 1; busy.put(id, mine); JSONArray turns = c.optJSONArray("turns"); String asked = ""; for (int i = 0; i < turns.length(); i++) if ("me".equals(turns.optJSONObject(i).optString("who"))) asked = turns.optJSONObject(i).optString("text"); boolean trend = TREND.equals(asked); JSONObject body; try { body = trend ? new JSONObject().put("action", "trend").put("niche", niche).put("place", "all").put("angle", "").put("to", "tl") : body(c, niche); if (!trend) { String teach = Teach.forAi(Teach.of(context)); if (!teach.isEmpty()) body.put("teach", teach); } } catch (JSONException e) { throw new IllegalStateException(e); } keep(); told(id);
        net.execute(() -> { JSONObject got = null; String wrong = null; boolean sign = false, lost = false, shut = false; try { got = Server.way.ask(trend ? "/api/box" : "/api/script", body); if (trend) got = trends(got); } catch (IOException e) { lost = true; } catch (Server.No e) { wrong = e.getMessage(); sign = e.signIn; shut = e.shut; } JSONObject g = got; String w = wrong; boolean s = sign, l = lost, k = shut; ui.post(() -> { before.run(); JSONObject at = get(id); if (at != null) set(at, "shut", k); done(id, mine, g, w, s, l); }); });
    }
    static JSONObject trends(JSONObject got) {
        JSONArray ideas = got.optJSONArray("ideas"), cards = new JSONArray(); for (int i = 0; ideas != null && i < ideas.length(); i++) { JSONObject o = ideas.optJSONObject(i), from = o.optJSONObject("from"); String source = from == null ? "" : from.optString("title"); cards.put(set(set(set(new JSONObject(), "kind", "idea"), "title", o.optString("topic")), "text", o.optString("why") + (source.isEmpty() ? "" : "\n\nMula sa: " + source))); }
        return set(set(new JSONObject(), "reply", cards.length() == 0 ? "Walang nakuhang uso ngayon. Subukan ulit mamaya." : "Galing ito sa Google Trends at Google News ngayon. Pumili ng gagawan ng script."), "cards", cards);
    }
    private void done(String id, int mine, JSONObject got, String wrong, boolean sign, boolean lost) {
        Integer now = busy.get(id); if (now == null || now != mine) { finish(); return; } busy.remove(id); JSONObject c = get(id); if (c == null) { finish(); return; }
        if (lost) { later(c); finish(); return; } boolean waited = c.optBoolean("waits"); c.remove("waits");
        if (wrong != null) { set(c, "failed", wrong); set(c, "sign", sign); } else { JSONArray cards = got.optJSONArray("cards"), next = got.optJSONArray("next"); JSONObject t = new JSONObject(); set(t, "who", "ai"); set(t, "text", got.optString("reply")); set(t, "cards", cards == null ? new JSONArray() : cards); set(t, "next", next == null ? new JSONArray() : next); if (waited) set(t, "late", true); c.optJSONArray("turns").put(t); set(c, "at", System.currentTimeMillis()); c.remove("failed"); }
        keep(); told(id); if (waited && !id.equals(open)) note(c, wrong); finish();
    }
    // No internet: the app gives what it has, and the question waits for the AI.
    private void later(JSONObject c) { JSONObject last = last(c); if (last != null && "me".equals(last.optString("who"))) c.optJSONArray("turns").put(Offline.answer(last.optString("text"))); set(c, "waits", true); c.remove("failed"); keep(); told(c.optString("id")); job(context); }

    /** What goes to the AI: the newest turns without those that the app made itself. Pure. */
    static JSONObject body(JSONObject chat, String niche) throws JSONException {
        JSONArray turns = chat.getJSONArray("turns"), out = new JSONArray(); int from = Math.max(0, turns.length() - 24);
        for (int i = from; i < turns.length(); i++) { JSONObject t = turns.getJSONObject(i); if (t.optBoolean("offline")) continue; boolean me = "me".equals(t.optString("who")); StringBuilder b = new StringBuilder(t.optString("text")); JSONArray cards = t.optJSONArray("cards"); for (int k = 0; cards != null && k < cards.length(); k++) { JSONObject d = cards.getJSONObject(k); b.append(b.length() > 0 ? "\n\n" : "").append('[').append(d.optString("kind")).append("] ").append(d.optString("title")).append('\n').append(d.optString("text")); } String words = cut(b.toString().trim(), 4000); if (!words.isEmpty()) out.put(new JSONObject().put("role", me ? "user" : "assistant").put("text", words)); }
        while (out.length() > 1 && !"user".equals(out.getJSONObject(out.length() - 1).getString("role"))) out.remove(out.length() - 1); return new JSONObject().put("turns", out).put("niche", niche);
    }

    /* ---------- what waits for the internet ---------- */

    private Runnable ended; private int asking = 0;
    /** Sends all questions that waited; then: when all have an answer, or there is no internet again. */
    void flush(Runnable then) { ended = then == null ? ended : then; for (JSONObject c : all()) if (c.optBoolean("waits") && !busy(c.optString("id"))) { asking++; send(c, () -> asking--); } finish(); }
    private void finish() { if (asking > 0 || ended == null) return; Runnable e = ended; ended = null; e.run(); }
    static void job(Context c) { try { c.getSystemService(JobScheduler.class).schedule(new JobInfo.Builder(JOB, new ComponentName(c, AskJob.class)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setBackoffCriteria(30000, JobInfo.BACKOFF_POLICY_EXPONENTIAL).build()); } catch (RuntimeException e) { /* it is sent when the app is opened */ } }

    private void note(JSONObject c, String wrong) {
        Words w = new Words(context); NotificationManager m = context.getSystemService(NotificationManager.class); m.createNotificationChannel(new NotificationChannel("chat", w.say("Sagot ng AI", "Answers of the AI"), NotificationManager.IMPORTANCE_DEFAULT)); int size = new Look(context).px(24); Bitmap b = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888); new Look.Icon(Icons.ALL.get("chat"), 0xffffffff, size).draw(new Canvas(b));
        PendingIntent go = PendingIntent.getActivity(context, 1, new Intent(context, MainActivity.class).setAction(MainActivity.CHAT).putExtra("chat", c.optString("id")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        m.notify(c.optString("id"), NOTE, new Notification.Builder(context, "chat").setSmallIcon(Icon.createWithBitmap(b)).setColor(Look.BLUE).setContentTitle(wrong == null ? w.say("May sagot na ang AI", "The AI has answered") : w.say("Hindi nasagot ng AI", "The AI did not answer")).setContentText(c.optString("name")).setContentIntent(go).setAutoCancel(true).build());
    }
}
