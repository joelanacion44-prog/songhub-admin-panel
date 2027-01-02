package app.eksena.studio;

import static org.junit.Assert.*;

import android.app.Activity;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;
import java.io.File;
import java.io.FileOutputStream;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.Shadows;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;
import org.robolectric.shadows.ShadowTextToSpeech;

@RunWith(RobolectricTestRunner.class) @Config(sdk = 34, qualifiers = "w360dp-h740dp-xhdpi") @GraphicsMode(GraphicsMode.Mode.NATIVE)
public class VoiceTest {
    private Activity activity; private Voice voice; private final List<String> did = new ArrayList<>();
    private static void idle() { Shadows.shadowOf(Looper.getMainLooper()).idle(); }
    private static android.speech.tts.Voice one(String name, Locale l, boolean net) { return new android.speech.tts.Voice(name, l, 400, 200, net, new HashSet<>()); }
    private void start(boolean filipino) { ShadowTextToSpeech.reset(); if (filipino) { ShadowTextToSpeech.addVoice(one("fil-b", new Locale("fil", "PH"), false)); ShadowTextToSpeech.addVoice(one("fil-net", new Locale("fil", "PH"), true)); ShadowTextToSpeech.addVoice(one("fil-a", new Locale("fil", "PH"), false)); ShadowTextToSpeech.addLanguageAvailability(new Locale("fil", "PH")); } ShadowTextToSpeech.addVoice(one("en-a", Locale.US, false)); ShadowTextToSpeech.addVoice(one("fr-a", Locale.FRANCE, false)); ShadowTextToSpeech.addLanguageAvailability(Locale.US); Voice.forget(); activity = Robolectric.buildActivity(Activity.class).setup().get(); activity.setTheme(R.style.App); voice = Voice.of(activity); Shadows.shadowOf(ShadowTextToSpeech.getLastTextToSpeechInstance()).getOnInitListener().onInit(TextToSpeech.SUCCESS); idle(); }
    @Before public void before() { start(true); }
    private VoicePage page(String text) { VoicePage p = new VoicePage(activity, new Words(activity), voice, text, new VoicePage.Host() { public void close() { did.add("close"); } public void save(String t, boolean s) { did.add((s ? "share " : "save ") + t); } public void get() { did.add("get"); } @Override public void video(String t) { did.add("video " + t); } }); activity.setContentView(p); idle(); return p; }
    private static void shot(View v, String name) throws Exception { int w = 720, h = 2300; v.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY)); v.layout(0, 0, w, h); Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888); v.draw(new Canvas(b)); new File("build/screens").mkdirs(); try (FileOutputStream o = new FileOutputStream("build/screens/" + name + ".png")) { b.compress(Bitmap.CompressFormat.PNG, 100, o); } }
    private static View says(View v, String text) { if (text.contentEquals(String.valueOf(v.getContentDescription()))) return v; if (v instanceof TextView && ((TextView) v).getText().toString().equals(text)) { View c = v; while (!c.isClickable() && c.getParent() instanceof View) c = (View) c.getParent(); return c; } if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) { View x = says(((ViewGroup) v).getChildAt(i), text); if (x != null) return x; } return null; }

    @Test public void theRowOfVoices() { List<String> ids = new ArrayList<>(); for (Voice.One v : voice.voices()) ids.add(v.id); assertEquals("[fil-a, fil-b, fil-net, en-a]", ids.toString()); assertTrue(voice.hasTagalog()); }
    @Test public void thePage() throws Exception { VoicePage p = page("Hindi na mahanap ni Ben ang kamay ni Nanay. Puno ng tao ang palengke."); says(p, "Filipino 2").performClick(); idle(); assertEquals("fil-b", voice.chosen()); shot(p, "voice"); says(p, "I-save ang audio").performClick(); says(p, "I-share").performClick(); assertEquals(2, did.size()); assertTrue(did.get(0).startsWith("save Hindi na")); start(false); p = page(""); assertNotNull(says(p, "Kumuha ng boses")); says(p, "Kumuha ng boses").performClick(); assertEquals("get", did.get(2)); shot(p, "voice-none"); }
    @Test public void readingAndStopping() { List<String> ends = new ArrayList<>(); voice.read("Magandang araw sa inyong lahat.", (w) -> ends.add(String.valueOf(w))); idle(); assertEquals("Magandang araw sa inyong lahat.", Shadows.shadowOf(ShadowTextToSpeech.getLastTextToSpeechInstance()).getLastSpokenText()); voice.read("Ikalawa ang isang ito.", (w) -> ends.add(String.valueOf(w))); idle(); voice.stop(); idle(); assertFalse(voice.reads()); assertEquals(2, ends.size()); }
    @Test public void piecesAndLanguage() { assertTrue(Voice.tagalog("Hindi na mahanap ni Ben ang kamay ni Nanay.")); assertFalse(Voice.tagalog("He could not find the hand of his mother in the crowd.")); List<String> p = Voice.pieces("Isa. Dalawa! Tatlo? " + new String(new char[90]).replace("\0", "mahaba ") + "dulo.", 100); for (String s : p) assertTrue(s.length() <= 100 && !s.isEmpty()); assertEquals("Isa. Dalawa! Tatlo?", p.get(0)); }
    @Test public void itIsKept() { voice.speed(130); voice.pitch(20); assertEquals(130, voice.speed()); assertEquals(50, voice.pitch()); }
    @Test public void whatWasReadStays() { VoicePage p = page("Magandang umaga."); says(p, "Gawing video sa Nodes").performClick(); assertTrue(did.toString().contains("video Magandang umaga.")); VoicePage q = page(""); assertNotNull(says(q, "Mga nabasa na")); says(q, "Alisin sa listahan").performClick(); assertNull(says(q, "Mga nabasa na")); }
}
