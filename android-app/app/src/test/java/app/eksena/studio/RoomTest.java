package app.eksena.studio;

import static org.junit.Assert.*;

import android.app.Activity;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.net.Uri;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ScrollView;
import android.widget.TextView;
import java.io.File;
import java.io.FileOutputStream;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;

/** The own screen of every tool, with the lists that are taken from the site. */
@RunWith(RobolectricTestRunner.class) @Config(sdk = 34, qualifiers = "w360dp-h740dp-xhdpi") @GraphicsMode(GraphicsMode.Mode.NATIVE)
public class RoomTest {
    private Activity activity; private Words words; private Lists lists; private final List<String> did = new ArrayList<>();
    private final Room.Host host = new Room.Host() { public void close() { did.add("close"); } public void open(String p) { did.add("open " + p); } public boolean isOpen(String p) { return p.equals("calendar.html"); } public void room(String id) { did.add("room " + id); } public void pick(boolean picture, String to, String aim) { did.add("pick " + picture + " " + to + " " + aim); } public void project(JSONObject p) { did.add("project " + p.optString("id")); } public void record() { did.add("record"); } };
    @Before public void start() { activity = Robolectric.buildActivity(Activity.class).setup().get(); activity.setTheme(R.style.App); words = new Words(activity); lists = new Lists(activity, words); }
    private Room room(String id) { Room r = new Room(activity, words, lists, id, host); activity.setContentView(r); return r; }
    private void shot(View v, String name) throws Exception { int w = 720, h = 1480; for (int i = 0; i < 2; i++) { v.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY)); v.layout(0, 0, w, h); ScrollView s = find(v); if (s == null || i == 1) break; h = Math.min(5200, h - s.getHeight() + s.getChildAt(0).getHeight()); } Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888); v.draw(new Canvas(b)); File dir = new File("build/screens"); dir.mkdirs(); try (FileOutputStream o = new FileOutputStream(new File(dir, name + ".png"))) { b.compress(Bitmap.CompressFormat.PNG, 100, o); } }
    private static ScrollView find(View v) { if (v instanceof ScrollView) return (ScrollView) v; if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) { ScrollView s = find(((ViewGroup) v).getChildAt(i)); if (s != null) return s; } return null; }
    private static View says(View v, String text) { if (v instanceof TextView && text.contentEquals(((TextView) v).getText()) || String.valueOf(v.getContentDescription()).startsWith(text)) { View c = v; while (!c.isClickable() && c.getParent() instanceof View) c = (View) c.getParent(); return c; } if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) { View x = says(((ViewGroup) v).getChildAt(i), text); if (x != null) return x; } return null; }
    private void press(Room r, String text, String then) { View v = says(r, text); assertNotNull(text, v); did.clear(); v.performClick(); assertEquals("[" + then + "]", did.toString()); }

    @Test public void theListsAreThoseOfTheSite() { assertTrue(lists.of("recipes").size() > 50); assertEquals(9, lists.of("crew").size()); assertEquals(9, lists.of("cursors").size()); assertEquals(360, lists.of("skills").size()); assertTrue(lists.of("staff").size() > 20); assertEquals(7, lists.of("goals").size()); assertEquals(6, lists.of("starts").size()); assertEquals(8, lists.of("rooms").size()); for (JSONObject o : lists.of("staff")) assertNotNull(o.optString("id"), lists.art("hq-" + o.optString("id"))); for (JSONObject o : lists.of("crew")) assertNotNull(lists.art("robot-f-" + o.optString("id") + "-1")); assertNotNull(lists.skill(359)); }
    @Test public void everyRoomIsDrawn() throws Exception {
        lists.projects(new JSONArray("[{\"id\":\"a1\",\"name\":\"Si Paolo sa palengke\",\"seconds\":41,\"clips\":3,\"thumb\":\"\"},{\"id\":\"b2\",\"name\":\"\",\"seconds\":12}]")); lists.characters(new JSONArray("[{\"id\":\"carlo123\",\"name\":\"Carlo\",\"who\":\"man\",\"thumb\":\"\"},{\"id\":\"ana12345\",\"name\":\"Ana\",\"who\":\"woman\",\"thumb\":\"\"}]")); press(room("characters"), "Carlo", "open nodes.html#tauhan=carlo123"); for (String id : Room.ALL) { Room r = room(id); shot(r, "room-" + id); assertNotNull(says(r, "Bumalik")); } shot(room("cursor:frame"), "room-cursor"); words.set(true); shot(room("nodes"), "room-en"); words.set(false);
        List<Videos.One> v = new ArrayList<>(); for (int i = 0; i < 5; i++) v.add(new Videos.One(Uri.parse("content://x/" + i), "v" + i, 1, 1, 1, null)); Picker.Host h = new Picker.Host() { public void take(Uri u) { did.add("take " + u); } public void gallery() { did.add("gallery"); } public void record() { did.add("record"); } public void close() { did.add("close"); } }; Picker p = new Picker(activity, words, h, v); activity.setContentView(p); shot(p, "picker"); did.clear(); says(p, "v3").performClick(); says(p, "Galing sa Gallery").performClick(); assertEquals("[take content://x/3, gallery]", did.toString());
    }
    @Test public void everythingLeadsToItsPlace() throws Exception {
        Room n = room("nodes"); press(n, "Buksan ang Nodes", "open nodes.html"); press(n, "3D piksel na kuwento", "open nodes.html#ayos=piksel"); says(n, "Video ko").performClick(); press(n, "I-edit ang video ko", "open nodes.html#ayos=akin"); press(n, "Bumalik", "close");
        press(room("live"), "Cutter", "pick false /live.html#kuha "); press(room("office"), "SEO", "open office.html#bot=seo"); press(room("office"), "Automation", "open office.html#auto"); Room e = room("editor"); press(e, "Sticker", "room cursor:sticker"); press(e, "Lagyan ng captions", "pick false /index.html#kuha goal:captions"); press(e, "Buksan lang", "open index.html#editor"); press(room("cursor:sticker"), "Baboy", "pick false /index.html#kuha skill:baboy"); press(room("photo"), "Alisin ang likod", "pick true /photo.html#simula=cut ");
        press(room("editor"), "Dokumentaryo", "pick false /index.html#kuha tpl:yt-doku"); { Room r = room("editor"); says(r, "Facebook").performClick(); press(r, "Reels na kuwento", "pick false /index.html#kuha tpl:fb-kuwento"); } for (JSONObject o : lists.of("templates")) assertNotNull(o.optString("id"), lists.skill(o.optInt("picture"))); press(room("youtube"), "Flop report", "open youtube.html#room=flop"); press(room("night"), "Mga automation", "open box.html#autos"); press(room("inbox"), "Mag-post", "open inbox.html#posting"); press(room("calendar"), "Bumalik sa nakabukas", "open calendar.html"); lists.projects(new JSONArray("[{\"id\":\"a1\",\"name\":\"Si Paolo\",\"seconds\":41}]")); press(room("projects"), "Si Paolo", "project a1"); assertEquals("a1", new Lists(activity, words).projects().get(0).optString("id"));
    }
    @Test public void everyRoomIsATool() { List<String> ids = new ArrayList<>(); for (String[] t : Shell.TOOLS) ids.add(t[0]); assertTrue(ids.containsAll(Room.ALL)); assertTrue(Arrays.asList(lists.art("hq-front-760") != null, lists.art("home-cine") != null).stream().allMatch((x) -> x)); }
}
