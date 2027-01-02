package app.eksena.studio;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.inputmethod.EditorInfo;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.HorizontalScrollView;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import java.io.IOException;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;
import java.util.concurrent.ExecutorService;
import org.json.JSONObject;

/** A spoken talk with Jarvis: the person speaks, he listens, thinks, answers with the voice of the phone, and listens again. The microphone is open only while it says so on the screen. */
final class TalkPage extends FrameLayout {
    interface Host { void close(); void may(Runnable yes, Runnable no); void act(String what, String words); void password(Runnable then); void voices(); String here(); boolean online(); }
    private final Look look; private final Words words; private final Host host; private final Voice voice; private final Mic mic; private final SharedPreferences kept; private final Handler ui = new Handler(Looper.getMainLooper()); private final ExecutorService net = Work.of(1); private final List<String[]> turns = new ArrayList<>();
    final JarvisView jarvis; private final TextView state, mine, answer; private final ImageView talk; private final EditText field; private final ScrollView scroll; private final LinearLayout ideas; private boolean gone = false, flowing; private int turn = 0, quiet = 0; private TextView flow, loud;

    TalkPage(Context context, Words words, Voice voice, Mic mic, Host host) {
        super(context); this.words = words; this.voice = voice; this.mic = mic; this.host = host; look = new Look(context); kept = context.getSharedPreferences("talk", Context.MODE_PRIVATE); flowing = kept.getBoolean("flow", true); setClickable(true); setDefaultFocusHighlightEnabled(false);
        android.graphics.drawable.GradientDrawable sky = new android.graphics.drawable.GradientDrawable(android.graphics.drawable.GradientDrawable.Orientation.TOP_BOTTOM, new int[] { 0xff02060d, 0xff07203a, 0xff02060d }); setBackground(sky);
        LinearLayout l = look.row(LinearLayout.VERTICAL); addView(l, Look.fill()); l.addView(look.head("bots", Look.BLUE, "Jarvis", say("Bumalik", "Back"), host::close));
        jarvis = new JarvisView(context); jarvis.setOnClickListener((v) -> press()); l.addView(jarvis, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1.25f));
        state = look.text("", 16, Look.SOFT, look.bold); state.setGravity(Gravity.CENTER); state.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE); l.addView(state, look.full(2));
        scroll = new ScrollView(context); scroll.setVerticalScrollBarEnabled(false); scroll.setFillViewport(true); LinearLayout said = look.row(LinearLayout.VERTICAL); said.setGravity(Gravity.CENTER_HORIZONTAL); said.setPadding(look.px(22), look.px(8), look.px(22), look.px(8)); mine = look.text("", 17, Look.GOLD, look.half); mine.setGravity(Gravity.CENTER); mine.setLineSpacing(0, 1.14f); said.addView(mine, look.full(0)); answer = look.text("", 22, Look.WHITE, look.half); answer.setGravity(Gravity.CENTER); answer.setLineSpacing(0, 1.16f); said.addView(answer, look.full(9)); scroll.addView(said); l.addView(scroll, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1));
        HorizontalScrollView h = new HorizontalScrollView(context); h.setHorizontalScrollBarEnabled(false); ideas = look.row(LinearLayout.HORIZONTAL); ideas.setPadding(look.px(14), 0, look.px(6), 0); h.addView(ideas); l.addView(h, look.full(4));
        LinearLayout r = look.row(LinearLayout.HORIZONTAL); r.setGravity(Gravity.CENTER); loud = side(kept.getBoolean("loud", true) ? say("May boses", "Voice on") : say("Walang boses", "Voice off"), () -> { boolean on = !kept.getBoolean("loud", true); kept.edit().putBoolean("loud", on).apply(); loud.setText(on ? say("May boses", "Voice on") : say("Walang boses", "Voice off")); if (!on) voice.stop(); });
        talk = look.icon("mic", 0xff03131f, 34); talk.setBackground(look.pressed(look.box(Look.BLUE, 38, 0), 38)); look.tap(talk, this::press); flow = side(flowing ? say("Tuloy-tuloy", "Non-stop") : say("Isa-isa", "One by one"), () -> { flowing = !flowing; kept.edit().putBoolean("flow", flowing).apply(); flow.setText(flowing ? say("Tuloy-tuloy", "Non-stop") : say("Isa-isa", "One by one")); });
        r.addView(loud, new LinearLayout.LayoutParams(0, look.px(48), 1)); LinearLayout.LayoutParams tp = Look.line(look.px(76), look.px(76)); tp.leftMargin = tp.rightMargin = look.px(14); r.addView(talk, tp); r.addView(flow, new LinearLayout.LayoutParams(0, look.px(48), 1)); r.setPadding(look.px(16), look.px(12), look.px(16), look.px(6)); l.addView(r);
        LinearLayout w = look.row(LinearLayout.HORIZONTAL); w.setGravity(Gravity.CENTER_VERTICAL); w.setPadding(look.px(14), look.px(6), look.px(14), look.px(14)); field = new EditText(context); field.setTextSize(17); field.setTextColor(Look.WHITE); field.setHintTextColor(0xff8fb0c4); field.setHint(say("O i-type dito", "Or type here")); field.setTypeface(look.half); field.setSingleLine(true); field.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES); field.setImeOptions(EditorInfo.IME_ACTION_SEND); field.setPadding(look.px(17), 0, look.px(17), 0); field.setBackground(look.box(0xff03101c, 25, 0xff1d5276)); field.setOnEditorActionListener((v, id, e) -> { send(); return true; });
        w.addView(field, new LinearLayout.LayoutParams(0, look.px(50), 1)); ImageView go = look.icon("go", Look.WHITE, 24); go.setContentDescription(say("Ipadala", "Send")); go.setBackground(look.pressed(look.box(Look.PANEL2, 25, Look.LINE), 25)); look.tap(go, this::send); LinearLayout.LayoutParams gp = Look.line(look.px(50), look.px(50)); gp.leftMargin = look.px(8); w.addView(go, gp); l.addView(w);
        mood(JarvisView.REST, mic.there() ? say("Pindutin ang mic at magsalita", "Press the mic and speak") : say("I-type ang gusto mong sabihin", "Type what you want to say")); String name = name(); answer.setText(name.isEmpty() ? say("Kumusta! Ako si Jarvis. Kausapin mo lang ako na parang kaibigan.", "Hello! I am Jarvis. Talk to me like to a friend.") : say("Kumusta, " + name + "! Ano ang maitutulong ko?", "Hello, " + name + "! What can I do for you?"));
        for (String[] s : new String[][] { { "Ano ang kaya mong gawin?", "What can you do?" }, { "Bigyan mo ako ng ideya ng video", "Give me an idea for a video" }, { "Bakit kaunti ang views ko?", "Why do I get few views?" }, { "Buksan ang Live editor", "Open the Live editor" }, { "Buksan ang Instructions", "Open the Instructions" } }) { TextView c = look.text(say(s[0], s[1]), 16, Look.WHITE, look.half); c.setGravity(Gravity.CENTER); c.setMinHeight(look.px(44)); c.setPadding(look.px(16), 0, look.px(16), 0); c.setBackground(look.pressed(look.box(0xff0b2138, 22, Look.LINE), 22)); look.tap(c, () -> hear(c.getText().toString())); LinearLayout.LayoutParams p = Look.line(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT); p.rightMargin = look.px(8); ideas.addView(c, p); }
    }
    private TextView side(String text, Runnable act) { TextView t = look.text(text, 15.5f, Look.WHITE, look.bold); t.setGravity(Gravity.CENTER); t.setMaxLines(1); t.setBackground(look.pressed(look.box(0xff0b2138, 24, Look.LINE), 24)); look.tap(t, act); return t; }
    private String say(String tl, String en) { return words.say(tl, en); }
    String name() { String n = Teach.of(getContext()).optString("call"); return n.isEmpty() ? kept.getString("name", "") : n; }
    private boolean english() { return Teach.english(Teach.of(getContext()), words.english()); }
    private void mood(int m, String text) { jarvis.mood(m); state.setText(text); state.setTextColor(m == JarvisView.HEARS ? 0xff57e39a : m == JarvisView.SPEAKS ? Look.GOLD : Look.SOFT); talk.setContentDescription(m == JarvisView.HEARS ? say("Itigil ang pakikinig", "Stop listening") : say("Magsalita", "Speak")); talk.setBackground(look.pressed(look.box(m == JarvisView.HEARS ? 0xff57e39a : Look.BLUE, 38, 0), 38)); }

    /** The one button: starts listening, or ends what he does now and listens; a second press while he listens closes the microphone. */
    void press() {
        if (gone) return; if (jarvis.mood() == JarvisView.HEARS) { turn++; mic.end(); mood(JarvisView.REST, say("Nakasara ang mic", "The mic is closed")); return; } turn++; voice.stop(); quiet = 0;
        if (!mic.there()) { mood(JarvisView.REST, say("Walang speech service ang phone na ito. I-type na lang sa ibaba.", "This phone has no speech service. Type below instead.")); field.requestFocus(); return; } host.may(this::listen, () -> mood(JarvisView.REST, say("Walang pahintot sa mikropono. I-type na lang, o payagan sa Settings ng phone.", "No permission for the microphone. Type instead, or allow it in the settings of the phone.")));
    }
    private void listen() {
        if (gone) return; int now = ++turn; mine.setText(""); mood(JarvisView.HEARS, say("Nakikinig…", "Listening…"));
        mic.start(english(), new Mic.Heard() {
            @Override public void part(String w) { if (now == turn) mine.setText(w); } @Override public void loud(float v) { if (now == turn) jarvis.level(v); } @Override public void all(String w) { if (now == turn) { quiet = 0; hear(w); } }
            @Override public void wrong(boolean silence, String why) { if (now != turn) return; if (silence && flowing && quiet++ < 1) { ui.postDelayed(() -> { if (now == turn) listen(); }, 350); return; } mood(JarvisView.REST, silence ? say("Wala akong narinig. Pindutin ang mic kapag magsasalita ka.", "I heard nothing. Press the mic when you want to speak.") : why.equals("net") ? say("Kailangan ng internet para makinig. Puwede ring i-type.", "Listening needs internet. You can also type.") : why.equals("language") ? say("Wala pang Filipino ang speech service ng phone. I-update ang Google app.", "The speech service has no Filipino yet. Update the Google app.") : why.equals("may") ? say("Walang pahintot sa mikropono.", "No permission for the microphone.") : say("Abala ang mic. Subukan ulit.", "The mic is busy. Try again.")); }
        });
    }
    private void send() { String t = field.getText().toString().trim(); if (t.isEmpty()) return; field.setText(""); mic.end(); voice.stop(); hear(t); }

    /** What the person said or wrote. */
    void hear(String text) {
        if (gone) return; int now = ++turn; mic.end(); voice.stop(); ((View) ideas.getParent()).setVisibility(GONE); mine.setText("“" + text + "”"); turns.add(new String[] { "me", text }); boolean english = english(); String does = Teach.act(Teach.of(getContext()), text), order = does == null ? text : does; if (does != null && does.matches("(?is)^(sabihin|say)[: ]+.+")) { reply(now, new Talk.Say(does.replaceFirst("(?i)^(sabihin|say)[: ]+", ""), "", "")); return; } if (does != null) { turns.remove(turns.size() - 1); turns.add(new String[] { "me", order }); } Talk.Say own = Talk.local(order, name(), english, Calendar.getInstance()); if (own != null) { reply(now, own); return; }
        if (!host.online()) { reply(now, new Talk.Say(Talk.offline(english), "", "")); return; } answer.setText(""); mood(JarvisView.THINKS, say("Nag-iisip…", "Thinking…")); JSONObject body = Talk.body(turns, name(), host.here(), Teach.forAi(Teach.of(getContext())));
        net.execute(() -> { Talk.Say got = null; String wrong = null; boolean shut = false; try { JSONObject o = Server.way.ask("/api/script", body); got = new Talk.Say(o.optString("reply"), Talk.act(o.optString("act")), o.optString("what")); } catch (IOException e) { wrong = say("Hindi ko maabot ang server. I-check ang internet mo.", "I cannot reach the server. Check your internet."); } catch (Server.No e) { wrong = e.getMessage(); shut = e.signIn || e.shut; } Talk.Say g = got; String w = wrong; boolean s = shut; ui.post(() -> { if (now != turn || gone) return; if (g != null) { reply(now, g); return; } turns.remove(turns.size() - 1); if (s) { reply(now, new Talk.Say(say("Para masagot ko iyan, kailangan muna ng password ng editor.", "To answer that, I need the password of the editor first."), "password", text)); return; } reply(now, new Talk.Say(w, "", "")); }); });
    }
    private void reply(int now, Talk.Say r) {
        if (now != turn || gone) return; turns.add(new String[] { "ai", r.say }); while (turns.size() > 24) turns.remove(0); answer.setText(r.say); scroll.scrollTo(0, 0); if (r.act.equals("name")) { kept.edit().putString("name", r.what).apply(); JSONObject t = Teach.of(getContext()); if (!t.optString("call").isEmpty()) Teach.keep(getContext(), Chats.set(t, "call", r.what)); } String text = Talk.spoken(r.say);
        if (!kept.getBoolean("loud", true) || text.isEmpty()) { mood(JarvisView.REST, say("Pindutin ang mic para sumagot", "Press the mic to answer")); ui.postDelayed(() -> after(now, r), 900); return; }
        mood(JarvisView.SPEAKS, say("Nagsasalita… pindutin para sumingit", "Speaking… press to cut in")); voice.read(text, (wrong) -> ui.post(() -> { if (now != turn || gone || "".equals(wrong)) return; if (wrong != null) { mood(JarvisView.REST, wrong); ui.postDelayed(() -> after(now, r), 700); } else after(now, r); }));
    }
    private void after(int now, Talk.Say r) {
        if (now != turn || gone) return; if (r.act.equals("password")) { mood(JarvisView.REST, say("Naghihintay ng password", "Waiting for the password")); host.password(() -> hear(r.what)); return; } if (r.act.equals("end")) { mood(JarvisView.REST, say("Pindutin ang mic kapag kailangan mo ako", "Press the mic when you need me")); return; }
        if (!r.act.isEmpty() && !r.act.equals("name")) { mood(JarvisView.REST, ""); host.act(r.act, r.what); return; } if (flowing && mic.there() && getContext().checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) == android.content.pm.PackageManager.PERMISSION_GRANTED && kept.getBoolean("loud", true)) listen(); else mood(JarvisView.REST, say("Pindutin ang mic para sumagot", "Press the mic to answer"));
    }
    /** The screen was left: nothing listens and nothing speaks any more. */
    void rest() { turn++; mic.end(); voice.stop(); if (!gone) mood(JarvisView.REST, say("Pindutin ang mic at magsalita", "Press the mic and speak")); }
    void end() { rest(); gone = true; ui.removeCallbacksAndMessages(null); net.shutdownNow(); }
}
