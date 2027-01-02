package app.eksena.studio;

import static org.junit.Assert.*;

import android.app.Activity;
import android.app.NotificationManager;
import android.app.job.JobScheduler;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.os.Looper;
import android.view.View;
import android.view.ViewGroup;
import android.widget.EditText;
import android.widget.ScrollView;
import android.widget.TextView;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.Shadows;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;

@RunWith(RobolectricTestRunner.class) @Config(sdk = 34, qualifiers = "w360dp-h740dp-xhdpi") @GraphicsMode(GraphicsMode.Mode.NATIVE)
public class ChatTest {
    private Activity activity; private Chats chats; private Words words; private Net net; private ChatPage page; private final List<String> did = new ArrayList<>(); private final List<JSONObject> sent = new ArrayList<>();
    private static final String ANSWER = "{\"reply\":\"Narito ang script na may **malinaw na wakas**.\",\"cards\":[{\"kind\":\"script\",\"title\":\"Ang batang hindi sumuko\",\"text\":\"Naligaw si Paolo sa gitna ng palengke. Wala siyang kilala. Pero may isang tindera na inabutan siya ng tubig. Sabay nilang hinintay ang nanay niya hanggang sa magsara ang huling tindahan. At doon, sa ilalim ng nag-iisang ilaw, nagkita silang muli.\"}],\"next\":[\"Gawing mas madrama\",\"Gawing 60 segundo\"]}";
    private final ChatPage.Host host = new ChatPage.Host() { public void close() { did.add("close"); } public void copy(String t) { did.add("copy " + t.length()); } public void share(String t) { did.add("share"); } public void video(String a, String b) { did.add("video " + a); } public void camera(String s) { did.add("camera"); } public void signIn() { did.add("sign in"); } public void web() { did.add("web"); } public void voice(String s) { did.add("voice"); } };

    @Before public void start() { Chats.forget(); activity = Robolectric.buildActivity(Activity.class).setup().get(); activity.setTheme(R.style.App); words = new Words(activity); net = Net.of(activity); net.told(true); idle(); chats = Chats.of(activity); Server.way = (path, body) -> { synchronized (sent) { sent.add(body); } assertEquals("/api/script", path); try { return new JSONObject(ANSWER); } catch (org.json.JSONException e) { throw new IOException(e); } }; }
    @After public void end() { if (page != null) page.end(); net.told(false); idle(); }
    private static void idle() { Shadows.shadowOf(Looper.getMainLooper()).idle(); }
    private void settle(String id) { for (int i = 0; i < 200 && chats.busy(id); i++) { try { Thread.sleep(10); } catch (InterruptedException e) { return; } idle(); } idle(); }
    private void show() { page = new ChatPage(activity, words, chats, net.online(), host); page.still = 2.2f; activity.setContentView(page); idle(); }
    private void online(boolean yes) { net.told(yes); idle(); if (page != null) page.net(yes); }
    private void shot(String name, boolean whole) throws Exception { idle(); int w = 720, h = 1480; for (int k = 0; k < 2; k++) { page.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY)); page.layout(0, 0, w, h); ScrollView s = find(page, ScrollView.class); if (!whole) break; h += Math.max(0, s.getChildAt(0).getHeight() - s.getHeight()); } idle(); if (whole) find(page, ScrollView.class).scrollTo(0, 0); Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888); page.draw(new Canvas(b)); File dir = new File("build/screens"); dir.mkdirs(); try (FileOutputStream o = new FileOutputStream(new File(dir, name + ".png"))) { b.compress(Bitmap.CompressFormat.PNG, 100, o); } }
    private static <X> X find(View v, Class<X> kind) { if (kind.isInstance(v)) return kind.cast(v); if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) { X x = find(((ViewGroup) v).getChildAt(i), kind); if (x != null) return x; } return null; }
    private static View says(View v, String text) { View exact = says(v, text, true); return exact != null ? exact : says(v, text, false); }
    private static boolean fits(CharSequence s, String text, boolean exact) { String t = String.valueOf(s); return exact ? t.equals(text) : t.startsWith(text); }
    private static View says(View v, String text, boolean exact) { if (v instanceof TextView && fits(((TextView) v).getText(), text, exact) || fits(v.getContentDescription(), text, exact)) { View c = v; while (!c.isClickable() && c.getParent() instanceof View) c = (View) c.getParent(); return c; } if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) { View x = says(((ViewGroup) v).getChildAt(i), text, exact); if (x != null) return x; } return null; }
    private void press(String text) { View v = says(page, text); assertNotNull(text, v); v.performClick(); idle(); }
    private void write(String text) { find(page, EditText.class).setText(text); press("Ipadala"); }

    @Test public void withInternetTheAiAnswers() throws Exception {
        show(); shot("chat-hello", true); press("Script na babasahin"); assertEquals("Isulat ang 30 segundong script tungkol sa ", find(page, EditText.class).getText().toString()); write("Isulat ang script tungkol sa batang naligaw"); String id = chats.all().get(0).optString("id"); settle(id); assertEquals(2, chats.get(id).optJSONArray("turns").length()); assertNotNull(says(page, "Ang batang hindi sumuko")); shot("chat-answer", true);
        press("Gawing video"); press("Basahin sa camera"); press("Gawing audio"); press("Kopyahin"); press("I-share"); press("Itabi"); assertEquals(1, chats.stars().length()); press("Gawing mas madrama"); settle(id); assertEquals(4, chats.get(id).optJSONArray("turns").length()); JSONArray t = sent.get(1).optJSONArray("turns"); assertEquals(3, t.length()); assertEquals("assistant", t.optJSONObject(1).optString("role")); assertTrue(t.optJSONObject(1).optString("text").contains("[script] Ang batang hindi sumuko\nNaligaw")); press("Ibang sagot"); settle(id); assertEquals(4, chats.get(id).optJSONArray("turns").length()); assertEquals("[video Ang batang hindi sumuko, camera, voice, copy 243, share]".replaceAll("\\d+", "#"), did.toString().replaceAll("\\d+", "#"));
    }
    @Test public void withoutInternetItHelpsAndAsksLater() throws Exception {
        online(false); show(); shot("chat-offline-hello", false); write("Isulat ang script tungkol sa batang naligaw sa palengke"); String id = chats.all().get(0).optString("id"); JSONObject c = chats.get(id); assertFalse(chats.busy(id)); assertTrue(c.optBoolean("waits")); assertEquals("Ang bilin ni Nanay", c.optJSONArray("turns").optJSONObject(1).optJSONArray("cards").optJSONObject(0).optString("title")); assertEquals(0, sent.size()); assertEquals(1, activity.getSystemService(JobScheduler.class).getAllPendingJobs().size()); shot("chat-offline", true);
        write("at lagyan ng twist"); page.end(); page = null; chats.settle(); Chats.forget(); chats = Chats.of(activity); assertEquals(1, chats.waiting()); // the app was closed in between
        online(true); AtomicInteger ended = new AtomicInteger(); chats.flush(ended::incrementAndGet); settle(id); assertEquals(1, ended.get()); assertEquals(0, chats.waiting()); JSONArray t = sent.get(0).optJSONArray("turns"); assertEquals(2, t.length()); assertEquals("user", t.optJSONObject(1).optString("role")); assertFalse(t.toString().contains("bilin")); assertTrue(chats.get(id).optJSONArray("turns").optJSONObject(4).optBoolean("late")); assertEquals(1, Shadows.shadowOf(activity.getSystemService(NotificationManager.class)).size()); show(); page.open(id); shot("chat-later", true);
    }
    @Test public void theLineBreaksWhileAsking() { Server.way = (p, b) -> { throw new IOException("gone"); }; show(); write("Ano ang magandang oras mag-post?"); String id = chats.all().get(0).optString("id"); settle(id); assertTrue(chats.get(id).optBoolean("waits")); assertTrue(chats.get(id).optJSONArray("turns").optJSONObject(1).optBoolean("offline")); press("Huwag nang ipasa sa AI"); assertEquals(0, chats.waiting()); }
    @Test public void aNoIsShownAndCanBeTriedAgain() throws Exception { Server.way = (p, b) -> Server.read(401, "{\"error\":\"Mag-sign in ulit sa Profile.\"}"); show(); write("Hello"); String id = chats.all().get(0).optString("id"); settle(id); assertEquals("Mag-sign in ulit sa Profile.", chats.get(id).optString("failed")); shot("chat-sign", false); press("Mag-sign in"); assertEquals("[sign in]", did.toString()); Server.way = (p, b) -> { try { return new JSONObject(ANSWER); } catch (org.json.JSONException e) { throw new IOException(e); } }; press("Subukan ulit"); settle(id); assertFalse(chats.get(id).has("failed")); assertEquals(2, chats.get(id).optJSONArray("turns").length()); }
    @Test public void popularNow() { List<String> paths = new ArrayList<>(); Server.way = (p, b) -> { paths.add(p + b.optString("action")); try { return new JSONObject("{\"ideas\":[{\"topic\":\"Ulan sa Maynila\",\"why\":\"Marami ang naghahanap.\",\"from\":{\"title\":\"bagyo\",\"searches\":5000}}]}"); } catch (org.json.JSONException e) { throw new IOException(e); } }; show(); press("Uso ngayon"); String id = chats.all().get(0).optString("id"); settle(id); assertEquals("[/api/boxtrend]", paths.toString()); assertNotNull(says(page, "Ulan sa Maynila")); assertNotNull(says(page, "Isulat ang script")); }
    @Test public void thePasswordOpensTheAiWhileTheStoreIsClosed() throws Exception {
        boolean[] open = { false }; Server.key = (p) -> { if (!p.equals("tama")) throw new Server.No("Mali ang password.", true); open[0] = true; return 5000L; }; Server.way = (p, b) -> { if (!open[0]) { Server.No no = new Server.No("Hindi maabot ang lalagyan ng mga settings.", false); no.shut = true; throw no; } try { return new JSONObject(ANSWER); } catch (org.json.JSONException e) { throw new IOException(e); } };
        show(); write("Hello"); String id = chats.all().get(0).optString("id"); settle(id); shot("chat-shut", false); press("Ilagay ang password"); android.app.AlertDialog d = (android.app.AlertDialog) org.robolectric.shadows.ShadowDialog.getLatestDialog(); EditText e = find(d.getWindow().getDecorView(), EditText.class); android.widget.CheckBox c = find(d.getWindow().getDecorView(), android.widget.CheckBox.class); c.performClick(); assertEquals(android.text.InputType.TYPE_CLASS_TEXT | android.text.InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD, e.getInputType());
        e.setText("mali"); d.getButton(android.app.AlertDialog.BUTTON_POSITIVE).performClick(); for (int i = 0; i < 20; i++) { Thread.sleep(10); idle(); } assertTrue(d.isShowing()); assertNotNull(says(d.getWindow().getDecorView(), "Mali ang password.")); e.setText("tama"); d.getButton(android.app.AlertDialog.BUTTON_POSITIVE).performClick(); for (int i = 0; i < 20; i++) { Thread.sleep(10); idle(); } settle(id); assertFalse(d.isShowing()); assertEquals(5000L, chats.device()); assertFalse(chats.get(id).has("failed")); assertEquals(2, chats.get(id).optJSONArray("turns").length());
    }
    @Test public void stopping() { java.util.concurrent.CountDownLatch hold = new java.util.concurrent.CountDownLatch(1); Server.way = (p, b) -> { try { hold.await(); return new JSONObject(ANSWER); } catch (Exception e) { throw new IOException(e); } }; show(); write("Hello"); String id = chats.all().get(0).optString("id"); press("Itigil"); assertFalse(chats.busy(id)); hold.countDown(); try { Thread.sleep(80); } catch (InterruptedException e) { return; } idle(); assertEquals(1, chats.get(id).optJSONArray("turns").length()); }
    @Test public void oldTalksComeAlongOnce() throws Exception { JSONArray old = new JSONArray("[{\"id\":\"a\",\"at\":1767000000000,\"name\":\"Lihim ng bahay\",\"turns\":[{\"who\":\"me\",\"text\":\"kuwento\"},{\"who\":\"ai\",\"text\":\"Ito\",\"cards\":[]}]},{\"bad\":1},{\"id\":\"b\",\"at\":1767100000000,\"name\":\"Pag-iipon\",\"turns\":[{\"who\":\"me\",\"text\":\"ipon\"}]}]"); assertEquals(2, chats.take(old, new JSONArray("[{\"kind\":\"list\",\"title\":\"T\",\"text\":\"x\"}]"))); assertEquals(0, chats.take(old, null)); show(); press("Mga dating chat"); shot("chat-list", false); press("Pag-iipon"); assertNotNull(says(page, "ipon")); assertFalse(page.back()); press("Mga dating chat"); press("Mga itinabi"); assertNotNull(says(page, "T")); assertTrue(page.back()); }
    @Test public void whatTheAppGivesWithoutInternet() throws Exception {
        String[][] want = { { "Bigyan mo ako ng 5 ideya ng video tungkol sa pag-iipon", "idea", "5" }, { "Bigyan mo ako ng 10 hook tungkol sa pagluluto", "list", "1" }, { "Gumawa ng title, caption at hashtags para sa video tungkol sa pag-aaral", "post", "1" }, { "Gumawa ng plano ng video sa loob ng 7 araw tungkol sa halaman", "list", "1" }, { "Isulat ang script tungkol sa huling text ng Tatay", "script", "1" }, { "nakakatakot na kuwento sa gabi", "script", "1" }, { "Ano ang bitrate?", "", "0" } };
        for (String[] w : want) { JSONObject a = Offline.answer(w[0]); assertTrue(a.optBoolean("offline")); JSONArray c = a.optJSONArray("cards"); assertEquals(w[0], Integer.parseInt(w[2]), c.length()); for (int i = 0; i < c.length(); i++) assertEquals(w[1], c.optJSONObject(i).optString("kind")); } assertEquals("pag-iipon", Offline.subject("Bigyan mo ako ng 5 ideya ng video tungkol sa pag-iipon.")); assertEquals("batang naligaw sa palengke", Offline.subject("Isulat ang script tungkol sa batang naligaw sa palengke. Dapat may malinaw na wakas.")); assertEquals("#pagluluto #shorts #reels #pinoy #kuwento", Offline.tags("pagluluto")); assertEquals("Ang text ni Tatay", Offline.answer(want[4][0]).optJSONArray("cards").optJSONObject(0).optString("title")); assertEquals("Tatlong katok", Offline.answer(want[5][0]).optJSONArray("cards").optJSONObject(0).optString("title"));
    }
    @Test public void answersOfTheServer() { try { Server.read(403, "<html>"); fail(); } catch (Server.No e) { assertFalse(e.signIn); } try { Server.read(200, "<html>"); fail(); } catch (Server.No e) { assertNotNull(e.getMessage()); } }
}
