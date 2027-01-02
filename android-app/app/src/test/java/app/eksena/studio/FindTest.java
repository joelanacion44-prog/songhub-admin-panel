package app.eksena.studio;

import static org.junit.Assert.*;

import android.app.Activity;
import android.app.AlarmManager;
import android.app.NotificationManager;
import android.content.ComponentName;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.net.Uri;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;
import java.io.File;
import java.io.FileOutputStream;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collections;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.Shadows;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;

/** Finding, the tools on Home, many videos at once, and the reminder. */
@RunWith(RobolectricTestRunner.class) @Config(sdk = 34, qualifiers = "w360dp-h740dp-xhdpi") @GraphicsMode(GraphicsMode.Mode.NATIVE)
public class FindTest {
    private Activity activity; private Words words; private Lists lists; private final List<String> did = new ArrayList<>();
    private final FindPage.Host host = new FindPage.Host() { public void close() { } public void open(String p) { did.add("open " + p); } public boolean isOpen(String p) { return false; } public void room(String id) { did.add("room " + id); } public void pick(boolean b, String to, String aim) { did.add("pick " + b + " " + to + " " + aim); } public void project(JSONObject p) { did.add("project " + p.optString("id")); } public void record() { } public void page(String p) { did.add("page " + p); } public void play(Videos.One v) { did.add("play " + v.name); } public void wish(String w) { did.add("wish " + w); } };
    private final Videos.One film = new Videos.One(Uri.parse("content://media/v/1"), "lihim-ng-bahay.mp4", 9_000_000, 30_000, 1, null);
    @Before public void start() throws Exception { activity = Robolectric.buildActivity(Activity.class).setup().get(); activity.setTheme(R.style.App); words = new Words(activity); lists = new Lists(activity, words); lists.characters(new JSONArray("[{\"id\":\"carlo123\",\"name\":\"Carlo\"}]")); lists.projects(new JSONArray("[{\"id\":\"a1\",\"name\":\"Si Paolo\",\"seconds\":41}]")); }
    private FindPage page(String typed) { FindPage p = new FindPage(activity, words, lists, Collections.singletonList(film), host); activity.setContentView(p); p.field().setText(typed); return p; }
    private static View says(View v, String text) { if (v instanceof TextView && text.contentEquals(((TextView) v).getText()) || text.contentEquals(String.valueOf(v.getContentDescription()))) { View c = v; while (!c.isClickable() && c.getParent() instanceof View) c = (View) c.getParent(); return c; } if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) { View x = says(((ViewGroup) v).getChildAt(i), text); if (x != null) return x; } return null; }
    private void press(View in, String text) { View v = says(in, text); assertNotNull(text, v); v.performClick(); }
    private static void shot(View v, String name) throws Exception { v.measure(View.MeasureSpec.makeMeasureSpec(720, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(1480, View.MeasureSpec.EXACTLY)); v.layout(0, 0, 720, 1480); Bitmap b = Bitmap.createBitmap(720, 1480, Bitmap.Config.ARGB_8888); v.draw(new Canvas(b)); File dir = new File("build/screens"); dir.mkdirs(); try (FileOutputStream o = new FileOutputStream(new File(dir, name + ".png"))) { b.compress(Bitmap.CompressFormat.PNG, 100, o); } }

    @Test public void findsEverythingAndOpensIt() throws Exception {
        shot(page(""), "find-empty"); FindPage p = page("ulan"); shot(p, "find-ulan"); p = page("caption"); shot(p, "find-caption"); press(page("kalendaryo"), "Kalendaryo"); press(page("CARLO"), "Carlo"); press(page("paolo"), "Si Paolo"); press(page("lihim bahay"), "lihim-ng-bahay"); press(page("flop report"), "Flop report"); press(page("alisin likod"), "Alisin ang likod"); press(page("dalawang linya"), "Dalawang linya"); press(page("zzqx wala"), "Gumawa ng video tungkol dito");
        assertEquals("[page calendar.html, open nodes.html#tauhan=carlo123, project a1, play lihim-ng-bahay.mp4, open youtube.html#room=flop, pick true /photo.html#simula=" + lists.of("starts").get(1).optString("id") + " , pick false /index.html#kuha skill:title2, wish zzqx wala]", did.toString()); FindPage again = page(""); assertNotNull(says(again, "paolo")); press(again, "paolo"); assertEquals("paolo", again.field().getText().toString()); page("[(*"); page("   ");
    }
    @Test public void starsPutToolsOnHome() throws Exception {
        List<String> asked = new ArrayList<>(); Shell.Host h = new Shell.Host() { public void page(String p) { } public void wish(String w) { } public void back() { } public void play(Videos.One v) { } public void share(Videos.One v) { } public void edit(Videos.One v) { } public void remove(Videos.One v, Runnable then) { } @Override public void find() { asked.add("find"); } @Override public void rename(Videos.One v, Runnable t) { asked.add("rename " + v.name); } @Override public void shareAll(List<Videos.One> l) { asked.add("share " + l.size()); } @Override public void removeAll(List<Videos.One> l, Runnable then) { asked.add("remove " + l.size()); then.run(); } };
        Shell s = new Shell(activity, words, h); s.still = 2; activity.setContentView(s); s.show("all"); press(s, "Ilagay sa Home: YouTube"); press(s, "Alisin sa Home: Photo"); shot(s, "stars"); s.show("home"); assertNotNull(says(s, "YouTube")); assertNull(says(s, "Photo")); shot(s, "home-pins"); press(s, "Maghanap sa app"); assertEquals(6, s.pins().size()); s.show("all"); for (String n : new String[] { "Mag-record", "Inbox", "Settings", "24/7" }) press(s, "Ilagay sa Home: " + n); assertEquals(Shell.PINS, s.pins().size());
        List<Videos.One> v = new ArrayList<>(); for (int i = 0; i < 4; i++) v.add(new Videos.One(Uri.parse("content://media/v/" + i), (char) ('d' - i) + ".mp4", 1_000_000L * (i + 1), 1000L * (9 - i), 100 - i, null)); s.show("videos"); s.filled(v, Collections.emptyMap()); press(s, "Pangalan"); shot(s, "videos-order"); press(s, "Palitan ang pangalan"); press(s, "Pumili"); press(s, "Piliin: a.mp4"); press(s, "Piliin: c.mp4"); shot(s, "videos-choose"); press(s, "I-share"); assertTrue(s.back()); assertFalse(s.back()); press(s, "Pumili"); press(s, "Lahat"); press(s, "Burahin"); assertEquals("[find, rename a.mp4, share 2, remove 4]", asked.toString()); assertFalse(s.back());
    }
    @Test public void remindsEveryDay() {
        AlarmManager m = activity.getSystemService(AlarmManager.class); assertEquals(-1, Remind.at(activity)); Remind.set(activity, 18 * 60 + 30); assertEquals("6:30 PM", Remind.clock(Remind.at(activity))); assertEquals("12:05 AM", Remind.clock(5)); assertEquals(1, Shadows.shadowOf(m).getScheduledAlarms().size());
        Calendar c = Calendar.getInstance(); c.set(2027, Calendar.JANUARY, 2, 18, 30, 0); c.set(Calendar.MILLISECOND, 0); long t = c.getTimeInMillis(); assertEquals(t, Remind.next(18 * 60 + 30, t - 3600_000)); c.add(Calendar.DAY_OF_MONTH, 1); assertEquals(c.getTimeInMillis(), Remind.next(18 * 60 + 30, t));
        new Remind().onReceive(activity, new Intent("app.eksena.studio.RING")); assertEquals(1, Shadows.shadowOf(activity.getSystemService(NotificationManager.class)).size()); assertEquals(1, Shadows.shadowOf(m).getScheduledAlarms().size()); new Remind().onReceive(activity, new Intent(Intent.ACTION_BOOT_COMPLETED)); assertEquals(1, Shadows.shadowOf(activity.getSystemService(NotificationManager.class)).size()); Remind.set(activity, -1); assertEquals(0, Shadows.shadowOf(m).getScheduledAlarms().size());
    }
}
