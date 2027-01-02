package app.eksena.studio;

import static org.junit.Assert.*;

import android.app.Activity;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.view.View;
import android.view.ViewGroup;
import android.widget.EditText;
import android.widget.ScrollView;
import android.widget.TextView;
import java.io.File;
import java.io.FileOutputStream;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;
import org.robolectric.shadows.ShadowLooper;

/** The own screens of the account and the app, and the spoken talk. */
@RunWith(RobolectricTestRunner.class) @Config(sdk = 34, qualifiers = "w360dp-h740dp-xhdpi") @GraphicsMode(GraphicsMode.Mode.NATIVE)
public class PlaceTest {
    private Activity activity; private Words words; private Lists lists; private final List<String> did = new ArrayList<>(); private Server.Way was; private String answer = "all"; private final List<JSONObject> asked = new ArrayList<>();
    private final Place.Host host = new Place.Host() {
        public void close() { did.add("close"); } public void open(String p) { did.add("open " + p); } public void room(String i) { did.add("room " + i); } public void remind(Runnable t) { did.add("remind"); } public void mine() { did.add("mine"); } public void tongue(boolean e) { did.add("tongue " + e); } public void voices() { did.add("voices"); } public void talk() { did.add("talk"); } public void ask(String[] n, Runnable t) { did.add("ask " + n[0]); t.run(); } public void phone(String w) { did.add("phone " + w); } public void lock(boolean on, Runnable t) { did.add("lock " + on); activity.getSharedPreferences("eksena", 0).edit().putBoolean("lock", on).apply(); t.run(); } public void hide(boolean on) { did.add("hide " + on); } public void signOut(Runnable t) { did.add("out"); t.run(); } public void clean(Runnable t) { did.add("clean"); } public int videos() { return 7; } public void copy(String t) { }
    };
    @Before public void start() {
        Status.forget(); Voice.forget(); Place.tests = true; activity = Robolectric.buildActivity(Activity.class).setup().get(); activity.setTheme(R.style.App); words = new Words(activity); lists = new Lists(activity, words); was = Server.way;
        Server.way = (path, body) -> { synchronized (asked) { asked.add(body); } if (answer.equals("shut")) { Server.No no = new Server.No("Sarado", false); no.shut = true; throw no; } if (answer.equals("lost")) throw new java.io.IOException("x"); try { switch (body.optString("action")) {
            case "ownerState": return new JSONObject("{\"inside\":true,\"name\":\"Paolo Reyes\",\"ways\":{}}"); case "accounts": return new JSONObject("{\"youtube\":{\"name\":\"Kuwentong Pinoy\"},\"facebook\":null,\"instagram\":null}"); case "guardState": return new JSONObject("{\"locks\":[\"pin\"],\"on\":true}"); case "watchState": return new JSONObject("{\"devices\":[{}],\"events\":[{\"text\":\"May nag-sign in\",\"at\":1700000000000,\"level\":\"warn\",\"n\":2}]}");
            case "control": return new JSONObject("{\"people\":[{\"id\":\"a\",\"name\":\"Ana\",\"state\":\"in\",\"devices\":[{\"city\":\"Davao\"}]},{\"id\":\"b\",\"name\":\"Ben\",\"state\":\"wait\",\"devices\":[]}],\"seen\":[{\"kind\":\"wrong\",\"n\":3}],\"events\":[]}"); case "phishAsk": return new JSONObject("{\"level\":\"high\",\"why\":\"Humihingi ng OTP.\",\"todo\":\"Huwag sumagot.\"}");
            case "studio": { JSONArray d = new JSONArray(), v = new JSONArray(); for (int i = 0; i < 28; i++) d.put(new JSONObject().put("day", "2026-12-" + i).put("views", 300 + 90 * Math.sin(i * 0.7) + i * 22)); for (int i = 0; i < 5; i++) v.put(new JSONObject().put("title", new String[] { "Ang text ni Tatay", "Tatlong katok sa hatinggabi", "Batang nawala sa palengke", "Si Bantay sa gate", "Ang upuan ni Lola" }[i]).put("views", 41200 / (i + 1)).put("likes", 830 / (i + 1)).put("comments", 41 - i).put("at", "2026-12-2" + i)); return new JSONObject().put("channel", new JSONObject().put("name", "Kuwentong Pinoy").put("subs", 1840).put("views", 302400)).put("total", new JSONObject("{\"views\":18250,\"estimatedMinutesWatched\":9100,\"averageViewPercentage\":71,\"subscribersGained\":140,\"subscribersLost\":9}")).put("before", new JSONObject("{\"views\":12000,\"estimatedMinutesWatched\":7000,\"averageViewPercentage\":64}")).put("parts", new JSONObject().put("days", d)).put("videos", v); }
            default: if (body.has("jarvis")) return new JSONObject("{\"reply\":\"Subukan mo ang kuwento ng batang naligaw. Gusto mo bang gawin ko?\",\"act\":\"none\",\"what\":\"\"}"); return new JSONObject(); } } catch (org.json.JSONException e) { throw new IllegalStateException(e); } };
    }
    @After public void stop() { Server.way = was; Place.tests = false; Status.forget(); }
    private void settle() throws Exception { for (int i = 0; i < 40; i++) { Thread.sleep(15); ShadowLooper.idleMainLooper(); } }
    private Place place(String id) throws Exception { Place p = new Place(activity, words, lists, id, host); activity.setContentView(p); settle(); return p; }
    private void shot(View v, String name, boolean whole) throws Exception { int w = 720, h = 1480; v.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY)); v.layout(0, 0, w, h); if (whole) { ScrollView s = find(v, ScrollView.class); h += Math.max(0, s.getChildAt(0).getHeight() - s.getHeight()); v.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY)); v.layout(0, 0, w, h); } Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888); v.draw(new Canvas(b)); File f = new File("build/screens"); f.mkdirs(); try (FileOutputStream o = new FileOutputStream(new File(f, name + ".png"))) { b.compress(Bitmap.CompressFormat.PNG, 100, o); } }
    private static <X> X find(View v, Class<X> kind) { if (kind.isInstance(v)) return kind.cast(v); if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) { X x = find(((ViewGroup) v).getChildAt(i), kind); if (x != null) return x; } return null; }
    private static View says(View v, String text) { if (v instanceof TextView && ((TextView) v).getText().toString().startsWith(text) || String.valueOf(v.getContentDescription()).startsWith(text)) { View c = v; while (!c.isClickable() && c.getParent() instanceof View) c = (View) c.getParent(); return c; } if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) { View x = says(((ViewGroup) v).getChildAt(i), text); if (x != null) return x; } return null; }
    private void press(View p, String text, String then) { View v = says(p, text); assertNotNull(text, v); did.clear(); v.performClick(); assertEquals("[" + then + "]", did.toString()); }

    @Test public void everyPlaceIsDrawn() throws Exception { for (String id : Place.ALL) shot(place(id), "place-" + id, true); words.set(true); for (String id : Place.ALL) shot(place(id), "place-en-" + id, true); words.set(false); }
    @Test public void settingsAreKeptForThePages() throws Exception {
        assertEquals("", Mine.script(activity)); Mine.put(activity, "name", "</script>Ana's"); Mine.put(activity, "seconds", "45"); String js = Mine.script(activity); assertTrue(js, js.contains("\\u003c") && !js.contains("</script>") && js.contains("\"seconds\":\"45\"")); assertEquals("45", Mine.get(activity, "seconds", "30"));
        Mine.told(activity, new JSONObject("{\"seconds\":\"15\"}"), 5); assertEquals("45", Mine.get(activity, "seconds", "30")); Mine.told(activity, new JSONObject("{\"seconds\":\"15\"}"), Long.MAX_VALUE); assertEquals("15", Mine.get(activity, "seconds", "30")); assertEquals(10, lists.of("mine").size());
        Place p = place("settings"); press(p, "Kausapin si Jarvis", "talk"); press(p, "Mga pahintulot", "phone app"); press(p, "Tatak mo", "open settings.html#brand"); assertNotNull(says(p, "Kuwentong Pinoy"));
    }
    @Test public void setupTellsWhatIsMissing() throws Exception { Place p = place("setup"); press(p, "Payagan ang mikropono", "ask android.permission.RECORD_AUDIO"); press(p, "I-connect ang Facebook Page", "open settings.html#accounts"); press(p, "Claude", "open setup.html#claude"); }
    @Test public void theLockAndPhishing() throws Exception { Place p = place("security"); assertNotNull(says(p, "Lagyan ng kandado ang app")); press(p, "Kandado ng app", "lock true"); assertNotNull(says(p, "Protektado ang app")); press(p, "Itago sa Recents", "hide true"); find(p, EditText.class).setText("Nanalo ka! Ibigay ang OTP mo"); for (TextView t : all(p)) if (t.getText().toString().equals("Suriin")) t.performClick(); settle(); assertNotNull(says(p, "⚠ Humihingi ng OTP.")); answer = "lost"; find(p, EditText.class).setText("Nanalo ka ng premyo! Ibigay ang OTP sa bit.ly/x ngayon din"); for (TextView t : all(p)) if (t.getText().toString().equals("Suriin")) t.performClick(); settle(); boolean found = false; for (TextView t : all(p)) found |= t.getText().toString().contains("Mukhang phishing"); assertTrue(found); }
    private static List<TextView> all(View v) { List<TextView> out = new ArrayList<>(); if (v instanceof TextView) out.add((TextView) v); if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) out.addAll(all(((ViewGroup) v).getChildAt(i))); return out; }
    @Test public void whatWasReadStaysWhenTheStoreIsClosed() throws Exception { place("youtube"); answer = "shut"; Place p = place("youtube"); assertNotNull(says(p, "Ang text ni Tatay")); assertNotNull(says(p, "Nakasara muna ang storage")); Status.forget(); answer = "shut"; p = place("control"); assertNotNull(says(p, "Nakasara muna ang storage")); shot(p, "place-shut", true); press(p, "Buksan ang page ng Control", "open control.html"); }
    @Test public void everyPlaceIsATool() { for (String id : Place.ALL) { assertEquals(id, Shell.toolOf(id)[0]); assertFalse(Room.ALL.contains(id)); } }

    @Test public void theBotsAreTaught() throws Exception {
        JSONObject t = new JSONObject("{\"lang\":\"mix\",\"call\":\"Boss\",\"rules\":[[\"Maikli ang sagot\",1],[\"Lumang utos\",0]],\"words\":[[\"pasabog\",\"malaking sorpresa\"]],\"acts\":[[\"trabaho\",\"Buksan ang Photo\"],[\"trabaho na\",\"Buksan ang Live editor\"],[\"kamusta ang benta\",\"Sabihin: Malakas po, Boss!\"]],\"skills\":[[\"pera\",\"donutpro\"]]}"); Teach.keep(activity, t); assertEquals("Buksan ang Live editor", Teach.act(t, "Jarvis, trabaho na!")); assertNull(Teach.act(t, "nagtatrabaho pa ako")); String ai = Teach.forAi(t); assertTrue(ai, ai.contains("pasabog") && !ai.contains("Lumang") && !ai.contains("donutpro")); assertEquals("", Teach.forAi(new JSONObject()));
        Place p = place("teach"); shot(p, "place-teach", true); assertNotNull(says(p, "Maikli ang sagot")); did.clear(); for (TextView x : all(p)) if (x.getText().toString().startsWith("+  Maging magalang")) x.performClick(); assertEquals("[mine]", did.toString()); assertEquals(3, Teach.list(Teach.of(activity), "rules").size()); assertTrue(Mine.script(activity).contains("teach"));
        List<String> acts = new ArrayList<>(); activity.getSharedPreferences("talk", 0).edit().putBoolean("loud", false).apply(); TalkPage k = new TalkPage(activity, words, Voice.of(activity), new Mic(activity) { @Override boolean there() { return false; } @Override void end() { } }, new TalkPage.Host() { public void close() { } public void may(Runnable y, Runnable n) { } public void act(String a, String w) { acts.add(a); } public void password(Runnable then) { } public void voices() { } public String here() { return ""; } public boolean online() { return true; } });
        assertEquals("Boss", k.name()); k.hear("Trabaho na"); ShadowLooper.idleMainLooper(2, java.util.concurrent.TimeUnit.SECONDS); assertEquals("[live]", acts.toString()); k.hear("Kamusta ang benta?"); assertNotNull(says(k, "Malakas po, Boss!")); k.hear("Ano ang ulam?"); settle(); assertTrue(asked.get(asked.size() - 1).getString("teach").contains("pasabog")); k.end();
    }

    /* ---------- the talk ---------- */

    private static Talk.Say local(String s) { Calendar c = Calendar.getInstance(); c.set(2027, Calendar.JANUARY, 2, 15, 29); return Talk.local(s, "", false, c); }
    @Test public void whatThePhoneKnowsByItself() {
        assertTrue(local("Ano ang kaya mong gawin?").say.startsWith("Kaya kong")); assertTrue(local("anong magagawa mo").say.startsWith("Kaya kong")); assertEquals("make", local("Gumawa ka ng video tungkol sa batang naligaw sa palengke").act); assertEquals("batang naligaw sa palengke", local("Jarvis, gumawa ka ng video tungkol sa batang naligaw sa palengke.").what); assertEquals("live", local("Buksan mo ang Live editor").act); assertEquals("photo", local("punta tayo sa photo editor").act); assertEquals("youtube", local("ipakita mo ang views ko").act); assertEquals("end", local("Salamat Jarvis").act); assertEquals("Alas 3:29 na ng hapon.", local("Anong oras na?").say); assertEquals("Ngayon ay Sabado, ika-2 ng Enero.", local("anong petsa ngayon").say);
        assertEquals("Paolo", local("Ako si paolo").what); assertEquals("name", local("tawagin mo akong Ana").act); assertTrue(local("Magandang hapon Jarvis").say.startsWith("Magandang hapon!")); assertTrue(Talk.local("sino ako", "Ana", false, Calendar.getInstance()).say.contains("Ana"));
        for (String s : new String[] { "Bakit kaunti ang views ko?", "Pagod na ako ngayon", "Ano ang magandang title sa kuwento ng multo?", "Paano buksan ang negosyo?", "ako si gutom" }) assertNull(s, local(s)); assertEquals("", Talk.act("none")); assertEquals("night", Talk.act("box")); assertEquals("make", Talk.act("make")); assertEquals("Hi tingnan mo", Talk.spoken("**Hi** 😀 tingnan mo https://x.com/a"));
    }
    @Test public void aTalkFromTheMouthToTheAnswer() throws Exception {
        Mic.Heard[] ear = { null }; Mic mic = new Mic(activity) { @Override boolean there() { return true; } @Override void start(boolean e, Heard h) { ear[0] = h; did.add("hears"); } @Override void end() { } }; List<String> acts = new ArrayList<>(); activity.getSharedPreferences("talk", 0).edit().putBoolean("loud", false).apply();
        TalkPage t = new TalkPage(activity, words, Voice.of(activity), mic, new TalkPage.Host() { public void close() { acts.add("close"); } public void may(Runnable y, Runnable n) { y.run(); } public void act(String a, String w) { acts.add(a + " " + w); } public void password(Runnable then) { acts.add("password"); answer = "all"; then.run(); } public void voices() { } public String here() { return "Screen: Home."; } public boolean online() { return true; } });
        activity.setContentView(t); t.jarvis.fixed = 2.2f; shot(t, "talk", false); t.press(); assertEquals("[hears]", did.toString()); assertEquals(JarvisView.HEARS, t.jarvis.mood()); ear[0].loud(0.9f); ear[0].part("bigyan mo ako"); shot(t, "talk-hears", false); ear[0].all("Bigyan mo ako ng ideya"); assertEquals(JarvisView.THINKS, t.jarvis.mood()); shot(t, "talk-thinks", false); settle(); assertNotNull(says(t, "Subukan mo ang kuwento")); JSONObject b = asked.get(asked.size() - 1); assertEquals("Bigyan mo ako ng ideya", b.getJSONArray("turns").getJSONObject(0).getString("text")); assertTrue(b.getString("jarvis").length() < 1200);
        t.jarvis.mood(JarvisView.SPEAKS); shot(t, "talk-speaks", false); answer = "shut"; t.hear("Ano ang masarap na ulam?"); settle(); ShadowLooper.idleMainLooper(2, java.util.concurrent.TimeUnit.SECONDS); assertEquals("[password]", acts.toString()); settle(); assertNotNull(says(t, "Subukan mo ang kuwento")); t.hear("buksan ang photo"); ShadowLooper.idleMainLooper(2, java.util.concurrent.TimeUnit.SECONDS); assertEquals("photo ", acts.get(1)); t.end();
    }
    @Test public void theNineFollowWhatWasTaught() throws Exception {
        JSONObject t = Teach.cursor(new JSONObject("{\"rules\":[[\"Maikli\",1]],\"edit\":{\"music\":\"epic\"}}"), "sticker", 0, 1); assertEquals(0, Teach.cursor(t, "sticker").optInt("on", 1)); assertEquals(3, Teach.many(t)); t = Teach.with(t, "rules", new ArrayList<>()); assertEquals("epic", t.getJSONObject("edit").getString("music")); assertEquals(0, Teach.cursor(Teach.cursor(t, "sticker", 1, 1), "sticker").length()); Teach.keep(activity, Teach.cursor(t, "sticker", 0, 1)); String js = Mine.script(activity); assertTrue(js, js.contains("'editor-teach'") && js.indexOf("sticker") > js.indexOf("'editor-teach'"));
        Place p = place("teach"); shot(p, "place-teach-nine", true); assertNotNull(says(p, "Pahinga")); find(p, EditText.class).setText("Benta, 50% off & libre"); did.clear(); for (TextView x : all(p)) if (x.getText().toString().equals("Gumawa")) x.performClick(); assertEquals("[open teach.html#gusto=Benta%2C%2050%25%20off%20%26%20libre]", did.toString());
    }
    @Test public void aSkillKeepsItsPlace() throws Exception {
        JSONObject t = Teach.with(new JSONObject("{\"skills\":[[\"kidlat\",\"kidlat\",\"head\"],[\"gabi\",\"gabiasul\"]]}"), "skills", Teach.list(new JSONObject("{\"skills\":[[\"kidlat\",\"kidlat\",\"head\"],[\"gabi\",\"gabiasul\"]]}"), "skills")); assertEquals("[[\"kidlat\",\"kidlat\",\"head\"],[\"gabi\",\"gabiasul\"]]", t.getJSONArray("skills").toString()); Teach.keep(activity, t); assertNotNull(says(place("teach"), "Kidlat, sa ulo"));
    }
}
