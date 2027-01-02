package app.eksena.studio;

import android.content.Context;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import java.io.File;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Reads aloud with the voice of the phone itself: free, and without internet when the voice is on the phone. It reads to the person, or into a sound file. Used from the thread of the screen. */
final class Voice {
    interface Done { void now(String wrong); }
    /** One voice of the phone. net: it needs internet. */
    static final class One { final android.speech.tts.Voice voice; final String id; final boolean tagalog, net; One(android.speech.tts.Voice v) { voice = v; id = v.getName(); tagalog = isTagalog(v.getLocale()); net = v.isNetworkConnectionRequired(); } }
    private static Voice one; private final Context context; private final SharedPreferences kept; private final Handler ui = new Handler(Looper.getMainLooper()); private TextToSpeech tts; private int state = 0; // 0 starting, 1 ready, -1 there is none
    private final List<Runnable> waiting = new ArrayList<>(); private final Map<String, Done> open = new HashMap<>(); private int count = 0; private Done reading = null; private String lastPart = "";

    static synchronized Voice of(Context c) { if (one == null) one = new Voice(c.getApplicationContext()); return one; }
    static synchronized void forget() { if (one != null && one.tts != null) one.tts.shutdown(); one = null; }
    private Voice(Context c) {
        context = c; kept = c.getSharedPreferences("voice", Context.MODE_PRIVATE);
        tts = new TextToSpeech(c, (status) -> ui.post(() -> { state = status == TextToSpeech.SUCCESS ? 1 : -1; if (state == 1) { tts.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build()); tts.setOnUtteranceProgressListener(new UtteranceProgressListener() { @Override public void onStart(String id) { } @Override public void onDone(String id) { ended(id, null); } @Override @Deprecated public void onError(String id) { ended(id, "Hindi nabasa ng boses ng phone."); } @Override public void onError(String id, int code) { ended(id, code == TextToSpeech.ERROR_NETWORK || code == TextToSpeech.ERROR_NETWORK_TIMEOUT ? "Kailangan ng internet ang boses na ito. Pumili ng iba." : code == TextToSpeech.ERROR_NOT_INSTALLED_YET ? "Dina-download pa ang boses. Subukan ulit mamaya." : "Hindi nabasa ng boses ng phone."); } @Override public void onStop(String id, boolean cut) { ended(id, ""); } }); } List<Runnable> w = new ArrayList<>(waiting); waiting.clear(); for (Runnable r : w) r.run(); }));
    }
    private void ended(String id, String wrong) { ui.post(() -> { Done d = open.remove(id); if (d != null) d.now(wrong); }); }
    void ready(Runnable then) { if (state != 0) then.run(); else waiting.add(then); }
    boolean there() { return state == 1; }

    static boolean isTagalog(Locale l) { String s = l.getLanguage(); return s.equals("fil") || s.equals("tl"); }
    private static final Pattern TL = Pattern.compile("(?<!\\p{L})(ang|mga|ng|nang|hindi|ito|siya|niya|ako|ko|mo|sa|na|ay|kay|para|kung|pero|wala|may|naman|lang|po|si|ni)(?!\\p{L})", Pattern.CASE_INSENSITIVE);
    /** Whether the words are Tagalog: at least one in eight is a small word of it. Pure. */
    static boolean tagalog(String text) { Matcher m = TL.matcher(text); int n = 0; while (m.find()) n++; return n * 8 >= text.trim().split("\\s+").length; }

    /** The Filipino voices first, those without internet before the others; then the English ones. */
    List<One> voices() {
        List<One> out = new ArrayList<>(); if (state != 1 || tts.getVoices() == null) return out; for (android.speech.tts.Voice v : tts.getVoices()) { if (v.getFeatures() != null && v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue; if (isTagalog(v.getLocale()) || v.getLocale().getLanguage().equals("en")) out.add(new One(v)); }
        out.sort((a, b) -> a.tagalog != b.tagalog ? (a.tagalog ? -1 : 1) : a.net != b.net ? (a.net ? 1 : -1) : a.id.compareTo(b.id)); return out;
    }
    boolean hasTagalog() { for (One v : voices()) if (v.tagalog && !v.net) return true; return false; }
    String chosen() { return kept.getString("id", ""); }
    void choose(String id) { kept.edit().putString("id", id).apply(); }
    // A narrator a little firmer and a little faster than the phone reads by itself.
    int speed() { return kept.getInt("speed", 108); }
    int pitch() { return kept.getInt("pitch", 95); }
    void speed(int percent) { kept.edit().putInt("speed", Math.max(50, Math.min(200, percent))).apply(); }
    void pitch(int percent) { kept.edit().putInt("pitch", Math.max(50, Math.min(160, percent))).apply(); }

    // n: the place of the voice in the row of its language, or -1 for the one that was chosen; tone: 0 for the chosen pitch.
    private String dress(String text, boolean english, int n, float tone) {
        List<One> all = voices(), mine = new ArrayList<>(); for (One v : all) if (v.tagalog != english && !v.net) mine.add(v); One use = null; String id = chosen(); if (n < 0) for (One v : all) if (v.id.equals(id)) use = v; if (use == null && !mine.isEmpty()) use = mine.get(Math.max(0, n) % mine.size());
        if (use != null) { if (tts.setVoice(use.voice) != TextToSpeech.SUCCESS) return "Hindi mabuksan ang boses ng phone."; } else { int got = tts.setLanguage(english ? Locale.US : new Locale("fil", "PH")); if (got < 0) { if (english) return "Walang English na boses ang phone."; /* read by another tongue that says the letters as Tagalog does */ if (tts.setLanguage(new Locale("es", "ES")) < 0 && tts.setLanguage(new Locale("id", "ID")) < 0) return "Walang Filipino na boses ang phone. I-download muna ito sa Text to speech."; } }
        tts.setSpeechRate(speed() / 100f); tts.setPitch(tone > 0 ? tone : pitch() / 100f); return null;
    }
    /** Whole sentences together, as long as the phone takes at once. Pure. */
    static List<String> pieces(String text, int most) { List<String> out = new ArrayList<>(); StringBuilder now = new StringBuilder(); for (String s : text.trim().split("(?<=[.!?…\\n])\\s+")) { while (s.length() > most) { int at = s.lastIndexOf(' ', most); if (at < 1) at = most; if (now.length() > 0) { out.add(now.toString()); now.setLength(0); } out.add(s.substring(0, at).trim()); s = s.substring(at).trim(); } if (now.length() > 0 && now.length() + s.length() + 1 > most) { out.add(now.toString()); now.setLength(0); } if (now.length() > 0) now.append(' '); now.append(s); } if (now.length() > 0) out.add(now.toString()); return out; }

    /** Reads to the person; done comes at the end, or with "" when it was stopped. */
    void read(String text, Done done) {
        stop(); ready(() -> { if (state != 1) { done.now("Walang Text to speech ang phone na ito."); return; } String wrong = dress(text, !tagalog(text), -1, 0); if (wrong != null) { done.now(wrong); return; } reading = done; List<String> parts = pieces(text, 600); for (int i = 0; i < parts.size(); i++) { String id = "r" + (count += 1); boolean last = i == parts.size() - 1; if (last) lastPart = id; open.put(id, (no) -> { if (no != null || last) finish(no); }); if (tts.speak(parts.get(i), i == 0 ? TextToSpeech.QUEUE_FLUSH : TextToSpeech.QUEUE_ADD, null, id) != TextToSpeech.SUCCESS) { finish("Hindi nabasa ng boses ng phone."); return; } } });
    }
    private void finish(String wrong) { Done d = reading; reading = null; if (d != null) d.now(wrong); }
    boolean reads() { return reading != null; }
    void stop() { if (reading == null) return; if (state == 1) tts.stop(); finish(""); }

    /** Reads into a WAV file. english: null, and the words tell it. */
    void file(String text, File to, Boolean english, int n, float tone, Done done) {
        ready(() -> { if (state != 1) { done.now("Walang Text to speech ang phone na ito."); return; } if (text.trim().isEmpty() || text.length() > TextToSpeech.getMaxSpeechInputLength()) { done.now("Hanggang " + TextToSpeech.getMaxSpeechInputLength() + " letra ang isang basa."); return; } String wrong = dress(text, english == null ? !tagalog(text) : english && !tagalog(text), n, tone); if (wrong != null) { done.now(wrong); return; } String id = "f" + (count += 1); open.put(id, (no) -> done.now(no != null ? (no.isEmpty() ? "Itinigil." : no) : to.length() < 100 ? "Walang tunog ang boses ng phone." : null)); if (tts.synthesizeToFile(text, new Bundle(), to, id) != TextToSpeech.SUCCESS) { open.remove(id); done.now("Hindi nagawa ang tunog."); } });
    }
}
