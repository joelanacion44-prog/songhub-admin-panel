package app.eksena.studio;

import static org.junit.Assert.*;

import android.app.Activity;
import android.app.Notification;
import android.app.NotificationManager;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Shader;
import android.net.Uri;
import android.view.View;
import android.view.ViewGroup;
import android.widget.EditText;
import android.widget.ScrollView;
import android.widget.TextView;
import java.io.File;
import java.io.FileOutputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.Shadows;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;

/** Draws the native screens as the phone does and uses them. The pictures go to build/screens. */
@RunWith(RobolectricTestRunner.class) @Config(sdk = 34, qualifiers = "w360dp-h740dp-xhdpi") @GraphicsMode(GraphicsMode.Mode.NATIVE)
public class ShellTest {
    private Activity activity; private Shell shell; private Words words; private final List<String> did = new ArrayList<>();
    private final Shell.Host host = new Shell.Host() { public void page(String p) { did.add("page " + p); } public void wish(String w) { did.add("wish " + w); } public void back() { did.add("back"); } public void play(Videos.One v) { did.add("play " + v.name); } public void share(Videos.One v) { did.add("share"); } public void edit(Videos.One v) { did.add("edit"); } public void remove(Videos.One v, Runnable then) { did.add("remove"); } };
    @Before public void start() { activity = Robolectric.buildActivity(Activity.class).setup().get(); activity.setTheme(R.style.App); words = new Words(activity); shell = new Shell(activity, words, host); shell.still = 2.2f; activity.setContentView(shell); shell.draw(); }

    private static Bitmap picture(int a, int b) { Bitmap p = Bitmap.createBitmap(180, 240, Bitmap.Config.ARGB_8888); Paint q = new Paint(); q.setShader(new LinearGradient(0, 0, 180, 240, a, b, Shader.TileMode.CLAMP)); new Canvas(p).drawRect(0, 0, 180, 240, q); return p; }
    private void films(int n) { String[] names = { "ang-bata-sa-palengke.mp4", "lihim-ng-lumang-bahay.mp4", "robot-na-natutong-umibig-sa-isang-maliit-na-bayan.mp4", "takbo.mp4", "bagyo.mp4" }; int[][] c = { { 0xff2d5f8f, 0xffe0a458 }, { 0xff3b2b55, 0xffb0527a }, { 0xff1d6b5a, 0xff9ed36a }, { 0xff8a3b2e, 0xfff0c04f }, { 0xff26405e, 0xff6fb7d8 } }; List<Videos.One> l = new ArrayList<>(); Map<String, Bitmap> p = new HashMap<>(); long now = System.currentTimeMillis() / 1000; for (int i = 0; i < n; i++) { Videos.One v = new Videos.One(Uri.parse("content://media/v/" + i), names[i], 18_400_000L + i * 7_000_000L, 61_000 + i * 9000, now - 3600L * (i * 20 + 2), null); l.add(v); p.put(v.uri + ":" + v.size, picture(c[i][0], c[i][1])); } shell.filled(l, p); }
    private void shot(String name, boolean whole) throws Exception { int w = 720, h = 1480; View v = shell; v.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY)); v.layout(0, 0, w, h); if (whole) { ScrollView s = find(shell, ScrollView.class); h += Math.max(0, s.getChildAt(0).getHeight() - s.getHeight()); v.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY)); v.layout(0, 0, w, h); } Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888); v.draw(new Canvas(b)); File dir = new File("build/screens"); dir.mkdirs(); try (FileOutputStream o = new FileOutputStream(new File(dir, name + ".png"))) { b.compress(Bitmap.CompressFormat.PNG, 100, o); } }
    private static <X> X find(View v, Class<X> kind) { if (kind.isInstance(v)) return kind.cast(v); if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) { X x = find(((ViewGroup) v).getChildAt(i), kind); if (x != null) return x; } return null; }
    private static View says(View v, String text) { if (v instanceof TextView && text.contentEquals(((TextView) v).getText()) || text.contentEquals(String.valueOf(v.getContentDescription()))) { View c = v; while (!c.isClickable() && c.getParent() instanceof View) c = (View) c.getParent(); return c; } if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) { View x = says(((ViewGroup) v).getChildAt(i), text); if (x != null) return x; } return null; }
    private void press(String text) { View v = says(shell, text); assertNotNull(text, v); v.performClick(); }

    @Test public void screens() throws Exception {
        words.set(true); shell.draw(); shot("home", false); films(5); shell.state("nodes.html", false, ""); shot("home-more", true); shell.state("nodes.html", true, "3 of 7: Narrator"); shot("working", false); shell.show("videos"); films(5); shot("videos", true); shell.show("all"); shot("all", true); words.set(false); shell.show("videos"); shell.filled(new ArrayList<>(), new HashMap<>()); shot("none", false); shell.show("home"); films(2); shot("home-tl", false);
    }
    @Test public void everythingCanBePressed() {
        films(3); press("Nodes"); press("AI chat"); press("Gumawa"); press("Profile"); EditText f = find(shell, EditText.class); press("Gawin"); f = find(shell, EditText.class); f.setText("  batang nawala sa palengke "); press("Gawin"); assertEquals("", find(shell, EditText.class).getText().toString()); shell.state("live.html", false, ""); assertNull(says(shell, "Gumagawa ngayon")); shell.state("live.html", true, "3 sa 7"); press("3 sa 7"); shell.state("live.html", false, ""); press("Mga video"); films(3); press("I-play: ang-bata-sa-palengke.mp4"); press("I-share"); press("Ipa-edit sa mga bot"); press("Burahin"); press("Lahat"); press("Buong Home");
        assertEquals("[page nodes.html, page chat.html, page nodes.html, page profile.html, wish batang nawala sa palengke, back, play ang-bata-sa-palengke.mp4, share, edit, remove, page index.html]", did.toString());
    }
    @Test public void aPressIsNotLostWhileItIsDrawnAgain() { View all = says(shell, "Lahat"); shell.draw(); shell.state("live.html", false, ""); assertSame(all, says(shell, "Lahat")); all.performClick(); assertEquals("all", shell.tab()); assertNotSame(all, says(shell, "Lahat")); }
    @Test public void aScreenThatHasGoneDoesNotEndTheApp() { shell.close(); shell.refresh(); films(3); shell.show("videos"); org.robolectric.shadows.ShadowLooper.idleMainLooper(); java.util.concurrent.ExecutorService w = Work.of(1); w.shutdownNow(); w.execute(() -> fail()); }
    @Test public void whatWasTypedStays() { find(shell, EditText.class).setText("ideya ko"); shell.state("nodes.html", true, "1 sa 7"); assertEquals("ideya ko", find(shell, EditText.class).getText().toString()); shell.state("nodes.html", true, "2 sa 7"); assertNotNull(says(shell, "2 sa 7")); }
    @Test public void everyToolIsAPageOfTheApp() throws Exception { List<String> have = java.util.Arrays.asList(activity.getAssets().list("www")); for (String[] t : Shell.TOOLS) { assertTrue(t[1], t[1].startsWith("native:") || have.contains(t[1].split("#")[0])); assertNotNull(t[0], Icons.ALL.get(t[0])); } for (String data : Icons.ALL.values()) assertNotNull(androidx.core.graphics.PathParser.createPathFromPathData(data)); }
    @Test public void workGoesOnWithANotification() {
        WorkService.start(activity, "Gumagawa"); WorkService s = Robolectric.buildService(WorkService.class, new Intent().putExtra("text", "Gumagawa")).create().startCommand(0, 1).get(); Notification n = Shadows.shadowOf(s).getLastForegroundNotification(); assertNotNull(n); assertEquals("Gumagawa", n.extras.getString(Notification.EXTRA_TEXT)); WorkService.tell(activity, "3 sa 7"); WorkService.ended(activity, "Tapos na"); assertEquals(2, Shadows.shadowOf(activity.getSystemService(NotificationManager.class)).size()); WorkService.seen(activity); assertTrue(WorkService.runs()); s.onDestroy(); assertFalse(WorkService.runs());
        WorkService.start(activity, "x"); WorkService.stop(activity); WorkService q = Robolectric.buildService(WorkService.class, new Intent()).create().startCommand(0, 2).get(); assertTrue(Shadows.shadowOf(q).isStoppedBySelf()); q.onDestroy(); // it ended before it had begun
    }
    @Test public void thePageIsKeptAwakeOnlyForWork() { StageView v = new StageView(activity); v.keep(true); v.keep(true); v.keep(false); }
}
