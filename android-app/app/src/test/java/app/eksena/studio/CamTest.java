package app.eksena.studio;

import static org.junit.Assert.*;

import android.app.Activity;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Shader;
import android.net.Uri;
import android.view.View;
import android.view.ViewGroup;
import android.widget.EditText;
import android.widget.TextView;
import java.io.File;
import java.io.FileOutputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.TimeUnit;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;
import org.robolectric.shadows.ShadowChoreographer;
import org.robolectric.shadows.ShadowLooper;

/** The recorder with a camera that is played here, and the opening of the app. */
@RunWith(RobolectricTestRunner.class) @Config(sdk = 34, qualifiers = "w360dp-h740dp-xhdpi") @GraphicsMode(GraphicsMode.Mode.NATIVE)
public class CamTest {
    private Activity activity; private Words words; private CamPage page; private final List<String> did = new ArrayList<>(); private Eye.Ear ear; private String fault = null;
    private final class Fake implements Eye {
        private final View v; Fake() { v = new View(activity) { @Override protected void onDraw(Canvas c) { Paint p = new Paint(Paint.ANTI_ALIAS_FLAG); p.setShader(new LinearGradient(0, 0, 0, getHeight(), 0xff8fb7cf, 0xff3f5a4a, Shader.TileMode.CLAMP)); c.drawPaint(p); p.setShader(null); p.setColor(0xffc98f63); c.drawCircle(getWidth() / 2f, getHeight() * 0.52f, 130, p); p.setColor(0xff2f4f8f); c.drawRoundRect(getWidth() * 0.2f, getHeight() * 0.63f, getWidth() * 0.8f, getHeight(), 90, 90, p); } }; }
        public View view() { return v; } public void open(boolean front, int lines, Ready then) { did.add("open " + (front ? "front " : "back ") + lines); then.then(fault); }
        public void start(String name, boolean sound, Ear e) { assertTrue(name, name.matches("Eksena kuha [\\d-]+ [\\d.]+\\.mp4")); did.add("start " + sound); ear = e; } public void hold(boolean s) { did.add(s ? "pause" : "resume"); } public void stop() { did.add("stop"); ear.done(Uri.parse("content://x/" + did.size()), "a.mp4", 12400, 18300000, null); }
        public boolean light(boolean on) { did.add("light " + on); return true; } public void bright(float p) { } public void near(float t) { did.add("near " + (int) t); } public boolean both() { return true; } public void seen(boolean on) { did.add("seen " + on); } public void close() { did.add("close"); }
    }
    private final CamPage.Host host = new CamPage.Host() { public void close() { did.add("leave"); } public void may(Runnable then, Runnable not) { then.run(); } public void play(Videos.One v) { did.add("play"); } public void remove(Videos.One v, Runnable then) { then.run(); } public void use(List<Uri> t, boolean bots) { did.add("use " + t.size() + " " + bots); } public void write() { did.add("write"); } };
    @Before public void start() { ShadowChoreographer.setPaused(true); ShadowChoreographer.setFrameDelay(java.time.Duration.ofMillis(16)); activity = Robolectric.buildActivity(Activity.class).setup().get(); activity.setTheme(R.style.App); words = new Words(activity); }
    private static void wait(int ms) { for (int i = 0; i < ms; i += 16) ShadowLooper.idleMainLooper(16, TimeUnit.MILLISECONDS); }
    private void open(String script) { page = new CamPage(activity, words, new Fake(), script, host); activity.setContentView(page); wait(100); }
    private void shot(View v, String name) throws Exception { int w = 720, h = 1480; v.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY)); v.layout(0, 0, w, h); Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888); v.draw(new Canvas(b)); File dir = new File("build/screens"); dir.mkdirs(); try (FileOutputStream o = new FileOutputStream(new File(dir, name + ".png"))) { b.compress(Bitmap.CompressFormat.PNG, 100, o); } }
    private static View says(View v, String text) { if (v.getVisibility() != View.VISIBLE) return null; if (v instanceof TextView && text.contentEquals(((TextView) v).getText()) || text.contentEquals(String.valueOf(v.getContentDescription()))) return v; if (v instanceof ViewGroup) for (int i = ((ViewGroup) v).getChildCount() - 1; i >= 0; i--) { View x = says(((ViewGroup) v).getChildAt(i), text); if (x != null) return x; } return null; }
    private void press(String text) { View v = says(page, text); assertNotNull(text, v); assertTrue(text, v.performClick()); }

    @Test public void recordsATake() throws Exception {
        open("Magandang umaga sa inyong lahat. Ngayon, ituturo ko kung paano mag-ipon kahit maliit ang sahod. Una, isulat ang bawat gastos."); assertEquals("[open front 1080]", did.toString()); shot(page, "camera");
        press("I-record"); shot(page, "camera-count"); assertNotNull(says(page, "3")); wait(3100); assertTrue(did.toString(), did.contains("start true")); ear.time(65000); assertNotNull(says(page, "1:05")); shot(page, "camera-on");
        press("I-pause"); press("Ituloy"); press("Itigil"); assertNotNull(says(page, "Mga kuha")); shot(page, "camera-takes"); assertTrue(did.toString().contains("pause, resume, stop")); press("I-play ang kuha 1"); press("I-edit ng 9 na bot"); press("Buksan sa Editor"); assertTrue(did.toString(), did.contains("use 1 true") && did.contains("use 1 false"));
        press("Burahin ang kuha 1"); assertNull(says(page, "Mga kuha"));
    }
    @Test public void settingsStay() throws Exception {
        open(""); assertNull(says(page, "Kuha 1")); press("Script at ayos"); shot(page, "camera-settings"); ((EditText) says(page, "Script")).setText("Bagong script ko"); press("Agad"); press("720p"); assertTrue(did.contains("open front 720")); press("Walang tunog"); press("Tapos"); press("Ibang camera"); assertTrue(did.contains("open back 720")); press("Ilaw"); press("Lapit"); assertTrue(did.contains("light true") && did.contains("near 2"));
        did.clear(); open(""); assertEquals("[open back 720]", did.toString()); assertNotNull(says(page, "Bagong script ko")); press("I-record"); assertTrue(did.contains("start false")); assertTrue(page.back()); assertTrue(did.contains("stop")); assertTrue(page.back()); assertFalse(page.back());
    }
    @Test public void leavingStopsTheCountdown() { open(""); press("I-record"); page.seen(false); wait(4000); assertFalse(did.contains("start true")); }
    @Test public void saysWhenThereIsNoCamera() { fault = "none"; open(""); assertNotNull(says(page, "Walang nakitang camera sa phone na ito.")); }
    @Test public void prompterKeepsPace() throws Exception { open("isa dalawa tatlo apat lima anim pito walo siyam sampu ".repeat(13)); shot(page, "camera-long"); Prompter p = null; View v = says(page, "isa dalawa tatlo apat lima anim pito walo siyam sampu ".repeat(13).trim()); p = (Prompter) v.getParent(); assertEquals((v.getHeight() - v.getPaddingTop() - v.getPaddingBottom()) / 60f, p.pace(), 0.5f); }
    @Test public void opening() throws Exception { boolean[] over = { false }; for (float t : new float[] { 0.35f, 0.7f, 1.0f, 1.3f, 2.1f }) { SplashView s = new SplashView(activity, () -> over[0] = true); s.fixed = t; shot(s, "splash-" + Math.round(t * 100)); } SplashView s = new SplashView(activity, () -> over[0] = true); activity.setContentView(s); wait(100); s.performClick(); wait(600); assertTrue(over[0]); }
}
