package app.eksena.studio;

import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.net.Uri;
import android.text.InputType;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.ViewGroup;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.SeekBar;
import android.widget.TextView;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;

/** The recorder as a native screen: the camera, a script that rolls, a countdown, pause, and the takes that go on to the editors. */
final class CamPage extends FrameLayout {
    interface Host { void close(); void may(Runnable then, Runnable not); void play(Videos.One v); void remove(Videos.One v, Runnable then); void use(List<Uri> takes, boolean bots); void write(); }
    static final class Take { final Videos.One video; boolean use = true; Take(Videos.One v) { video = v; } }
    private final Look look; private final Words words; private final Eye eye; private final Host host; private final SharedPreferences kept; private final List<Take> takes = new ArrayList<>();
    private final Prompter prompter; private final TextView clock, count, note, zoom; private final ImageView turn, torch, grid; private final Shutter shutter; private final Lines lines; private final FrameLayout sheet; private final TextView shelf; private final LinearLayout top, bottom; private String script; private boolean front, records = false, holds = false, counts = false, lit = false, open = false; private float times = 1; private int left = 0; private final Runnable tick = this::tick;

    CamPage(Context context, Words words, Eye eye, String script, Host host) {
        super(context); this.words = words; this.eye = eye; this.host = host; look = new Look(context); kept = context.getSharedPreferences("camera", Context.MODE_PRIVATE); this.script = script.isEmpty() ? kept.getString("script", "") : script; front = kept.getBoolean("front", true); setBackgroundColor(0xff000000); setClickable(true); setKeepScreenOn(true); setMotionEventSplittingEnabled(false);
        addView(eye.view(), Look.fill()); lines = new Lines(context); lines.setVisibility(kept.getBoolean("grid", false) ? VISIBLE : GONE); addView(lines, Look.fill());
        LinearLayout above = look.row(LinearLayout.VERTICAL); addView(above, new LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.TOP)); top = look.row(LinearLayout.HORIZONTAL); top.setGravity(Gravity.CENTER_VERTICAL); top.setPadding(look.px(6), look.px(6), look.px(6), look.px(6)); top.setBackgroundColor(0x8002060d); above.addView(top);
        round(top, "back", say("Isara ang camera", "Close the camera"), this::leave); clock = look.text("0:00", 19, Look.WHITE, look.bold); clock.setGravity(Gravity.CENTER); top.addView(clock, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1)); torch = round(top, "torch", say("Ilaw", "Light"), this::torch); grid = round(top, "grid", say("Guhit na gabay", "Guide lines"), () -> { boolean on = lines.getVisibility() != VISIBLE; lines.setVisibility(on ? VISIBLE : GONE); kept.edit().putBoolean("grid", on).apply(); marks(); }); round(top, "gear", say("Script at ayos", "Script and settings"), this::settings);
        prompter = new Prompter(context, look); above.addView(prompter, Look.line(ViewGroup.LayoutParams.MATCH_PARENT, look.px(210))); prompter();
        count = look.text("", 130, Look.WHITE, look.bold); count.setGravity(Gravity.CENTER); count.setShadowLayer(look.px(10), 0, 0, 0xff000000); count.setVisibility(GONE); addView(count, new LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER));
        note = look.text("", 17, Look.WHITE, look.half); note.setGravity(Gravity.CENTER); note.setLineSpacing(0, 1.2f); note.setPadding(look.px(18), look.px(13), look.px(18), look.px(13)); note.setBackground(look.box(0xe608182a, 12, Look.LINE)); LayoutParams np = new LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER); np.setMargins(look.px(24), look.px(120), look.px(24), 0); addView(note, np); note.setVisibility(GONE);
        bottom = look.row(LinearLayout.VERTICAL); bottom.setGravity(Gravity.CENTER_HORIZONTAL); bottom.setPadding(look.px(18), look.px(10), look.px(18), look.px(20)); bottom.setBackgroundColor(0x8002060d); addView(bottom, new LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM));
        zoom = look.text("1x", 17, Look.WHITE, look.bold); zoom.setGravity(Gravity.CENTER); zoom.setBackground(look.pressed(look.box(0xcc0d2540, 24, Look.LINE), 24)); zoom.setContentDescription(say("Lapit", "Zoom")); look.tap(zoom, () -> { times = times >= 3 ? 1 : times + 1; eye.near(times); zoom.setText((int) times + "x"); }); bottom.addView(zoom, Look.line(look.px(58), look.px(48)));
        LinearLayout keys = look.row(LinearLayout.HORIZONTAL); keys.setGravity(Gravity.CENTER_VERTICAL); shelf = look.text("0", 19, Look.WHITE, look.bold); shelf.setGravity(Gravity.CENTER); shelf.setBackground(look.pressed(look.box(Look.PANEL2, 12, Look.LINE), 12)); look.tap(shelf, this::shelf); place(keys, shelf, 58); shutter = new Shutter(context); look.tap(shutter, this::press); place(keys, shutter, 84); turn = look.icon("turn", Look.WHITE, 28); turn.setBackground(look.pressed(look.box(Look.PANEL2, 29, Look.LINE), 29)); look.tap(turn, this::turn); place(keys, turn, 58); bottom.addView(keys, look.full(10));
        sheet = new FrameLayout(context); sheet.setVisibility(GONE); addView(sheet, Look.fill()); marks();
        post(() -> host.may(this::open, () -> tell(say("Kailangan ng app ang camera at mic para makapag-record. Payagan ito sa Settings ng phone.", "The app needs the camera and the microphone to record. Allow them in the settings of the phone."))));
    }
    private String say(String tl, String en) { return words.say(tl, en); }
    private void place(LinearLayout to, View v, int size) { FrameLayout f = new FrameLayout(getContext()); f.addView(v, new LayoutParams(look.px(size), look.px(size), Gravity.CENTER)); to.addView(f, new LinearLayout.LayoutParams(0, look.px(86), 1)); }
    private ImageView round(LinearLayout to, String icon, String name, Runnable act) { ImageView b = look.icon(icon, Look.WHITE, 25); b.setContentDescription(name); b.setBackground(look.pressed(null, 24)); look.tap(b, act); to.addView(b, Look.line(look.px(48), look.px(48))); return b; }
    void tell(String text) { note.setText(text); note.setVisibility(text.isEmpty() ? GONE : VISIBLE); }
    private final Runnable hush = () -> tell("");
    private void tellShort(String text) { tell(text); removeCallbacks(hush); postDelayed(hush, 2600); }

    /* ---------- the camera ---------- */

    private void open() { open = false; lit = false; times = 1; zoom.setText("1x"); eye.open(front, kept.getInt("lines", 1080), (wrong) -> { open = wrong == null; if (open) tell(""); else tell(wrong.equals("none") ? say("Walang nakitang camera sa phone na ito.", "No camera was found on this phone.") : say("Hindi mabuksan ang camera. Isara ang ibang app na gumagamit nito, tapos subukan ulit.", "The camera did not open. Close other apps that use it, then try again.")); marks(); }); }
    private void marks() {
        shutter.set(records, holds); boolean free = !records && !counts; turn.setImageDrawable(new Look.Icon(Icons.ALL.get(records ? holds ? "play" : "pause" : "turn"), Look.WHITE, look.px(28))); turn.setContentDescription(records ? holds ? say("Ituloy", "Resume") : say("I-pause", "Pause") : say("Ibang camera", "Other camera")); turn.setVisibility(records || eye.both() ? VISIBLE : INVISIBLE); turn.setEnabled(!counts);
        shutter.setContentDescription(records || counts ? say("Itigil", "Stop") : say("I-record", "Record")); shelf.setText(String.valueOf(takes.size())); shelf.setVisibility(free && !takes.isEmpty() ? VISIBLE : INVISIBLE); shelf.setContentDescription(takes.size() + say(" na kuha", " takes")); torch.setVisibility(front ? GONE : VISIBLE); torch.setColorFilter(lit ? Look.GOLD : Look.WHITE); grid.setColorFilter(lines.getVisibility() == VISIBLE ? Look.BLUE : Look.WHITE); clock.setTextColor(records && !holds ? 0xffff5b5b : Look.WHITE);
    }
    private void torch() { lit = !lit; if (!eye.light(lit)) { lit = false; tellShort(say("Walang ilaw ang camera na ito.", "This camera has no light.")); } marks(); }
    private void turn() { if (records) { holds = !holds; eye.hold(holds); prompter.go(!holds); marks(); return; } if (!open) return; front = !front; kept.edit().putBoolean("front", front).apply(); open(); marks(); }
    private void press() {
        if (counts) { counts = false; removeCallbacks(tick); count.setVisibility(GONE); marks(); return; } if (records) { eye.stop(); return; } if (!open) { host.may(this::open, () -> { }); return; }
        tell(""); prompter.top(); left = kept.getInt("wait", 3); if (left == 0) { start(); return; } counts = true; marks(); count.setVisibility(VISIBLE); tick();
    }
    private void tick() { if (!counts) return; if (left == 0) { counts = false; count.setVisibility(GONE); start(); return; } count.setText(String.valueOf(left--)); performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK); postDelayed(tick, 1000); }
    private void start() {
        records = true; holds = false; clock.setText("0:00"); marks(); String name = "Eksena kuha " + new SimpleDateFormat("yyyy-MM-dd HH.mm.ss", Locale.US).format(new Date()) + ".mp4";
        try { eye.start(name, kept.getBoolean("sound", true), new Eye.Ear() {
            @Override public void time(long ms) { if (ms > 0 && records && !holds && !prompter.runs()) prompter.go(true); /* the script waits for the first picture */ clock.setText(Videos.length(ms / 1000)); }
            @Override public void done(Uri uri, String kind, long ms, long size, String wrong) {
                records = holds = false; prompter.go(false); if (uri != null) takes.add(new Take(new Videos.One(uri, kind, size, ms, System.currentTimeMillis() / 1000, null))); marks();
                if ("full".equals(wrong)) tell(say("Puno na ang storage ng phone. Na-save ang nakuha bago napuno.", "The storage of the phone is full. What came before is saved.")); else if ("short".equals(wrong)) tell(say("Masyadong maikli ang kuha, kaya walang na-save.", "The take was too short, so nothing was saved.")); else if (uri == null) tell(say("Hindi na-save ang kuha. Subukan ulit.", "The take was not saved. Try again.")); else if (isAttachedToWindow()) shelf();
            }
        }); } catch (RuntimeException e) { records = false; marks(); tell(say("Hindi makapag-record ang camera. Isara at buksan ulit ito.", "The camera cannot record. Close it and open it again.")); }
    }

    /* ---------- the script and the settings ---------- */

    private void prompter() { prompter.show(script, kept.getInt("size", 26), kept.getInt("speed", 130)); }
    void script(String text) { script = text; kept.edit().putString("script", text).apply(); prompter(); }
    private LinearLayout raise(String title) { // a board over the lower part
        sheet.removeAllViews(); sheet.setVisibility(VISIBLE); sheet.setBackgroundColor(0x8802060d); sheet.setOnClickListener((v) -> lower()); LinearLayout b = look.row(LinearLayout.VERTICAL); b.setClickable(true); b.setBackground(look.box(0xff08182a, 18, Look.LINE)); b.setPadding(look.px(16), look.px(8), look.px(16), look.px(14)); LinearLayout h = look.row(LinearLayout.HORIZONTAL); h.setGravity(Gravity.CENTER_VERTICAL); TextView t = look.text(title, 21, Look.WHITE, look.bold); t.setAccessibilityHeading(true); h.addView(t, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1)); TextView x = look.button(say("Tapos", "Done"), false, this::lower); h.addView(x); b.addView(h);
        ScrollView s = new ScrollView(getContext()); s.setVerticalScrollBarEnabled(false); LinearLayout l = look.row(LinearLayout.VERTICAL); l.setPadding(0, 0, 0, look.px(8)); s.addView(l); b.addView(s); LayoutParams p = new LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM); p.topMargin = look.px(70); sheet.addView(b, p); return l;
    }
    private void lower() { View f = sheet.findFocus(); if (f != null) { ((android.view.inputmethod.InputMethodManager) getContext().getSystemService(Context.INPUT_METHOD_SERVICE)).hideSoftInputFromWindow(f.getWindowToken(), 0); f.clearFocus(); } sheet.setVisibility(GONE); sheet.removeAllViews(); }
    private interface Pick { void of(int value); }
    private void choice(LinearLayout to, String name, int[] values, String[] names, int now, Pick act) { to.addView(look.text(name, 17, Look.WHITE, look.bold), look.full(18)); LinearLayout r = look.row(LinearLayout.HORIZONTAL); for (int i = 0; i < values.length; i++) { int v = values[i]; TextView b = look.text(names[i], 16.5f, v == now ? 0xff03131f : Look.WHITE, look.bold); b.setGravity(Gravity.CENTER); b.setBackground(look.pressed(look.box(v == now ? Look.BLUE : Look.PANEL2, 10, v == now ? 0 : Look.LINE), 10)); b.setSelected(v == now); look.tap(b, () -> { act.of(v); int at = r.indexOfChild(b); for (int k = 0; k < r.getChildCount(); k++) { TextView o = (TextView) r.getChildAt(k); boolean on = k == at; o.setSelected(on); o.setTextColor(on ? 0xff03131f : Look.WHITE); o.setBackground(look.pressed(look.box(on ? Look.BLUE : Look.PANEL2, 10, on ? 0 : Look.LINE), 10)); } }); LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(0, look.px(48), 1); if (i > 0) p.leftMargin = look.px(7); r.addView(b, p); } to.addView(r, look.full(8)); }
    private void slide(LinearLayout to, String name, int now, int from, int until, Pick act) { TextView t = look.text(name, 17, Look.WHITE, look.bold); to.addView(t, look.full(18)); SeekBar s = new SeekBar(getContext()); s.setMax(until - from); s.setProgress(now - from); s.setContentDescription(name); s.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() { public void onProgressChanged(SeekBar b, int n, boolean user) { act.of(from + n); } public void onStartTrackingTouch(SeekBar b) { } public void onStopTrackingTouch(SeekBar b) { } }); to.addView(s, Look.line(ViewGroup.LayoutParams.MATCH_PARENT, look.px(48))); }
    private void settings() {
        if (records || counts) return; LinearLayout l = raise(say("Script at ayos", "Script and settings")); EditText f = new EditText(getContext()); f.setText(script); f.setHint(say("Isulat o i-paste ang babasahin mo. Gagalaw ito sa screen habang nagre-record.", "Write or paste what you will read. It rolls on the screen while you record.")); f.setTextSize(17); f.setTextColor(Look.WHITE); f.setHintTextColor(0xff8fb0c4); f.setTypeface(look.half); f.setGravity(Gravity.TOP); f.setMinLines(4); f.setMaxLines(7); f.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES); f.setPadding(look.px(14), look.px(12), look.px(14), look.px(12)); f.setBackground(look.box(Look.NIGHT, 12, Look.LINE)); f.setContentDescription(say("Script", "Script"));
        f.addTextChangedListener(new android.text.TextWatcher() { public void beforeTextChanged(CharSequence a, int b, int c, int d) { } public void onTextChanged(CharSequence a, int b, int c, int d) { } public void afterTextChanged(android.text.Editable e) { script(e.toString()); } }); l.addView(f, look.full(8)); l.addView(look.button(say("Magpasulat sa AI chat", "Let the AI chat write it"), false, () -> { lower(); host.write(); }), look.full(10));
        slide(l, say("Bilis ng script", "Speed of the script"), kept.getInt("speed", 130), 70, 220, (v) -> { kept.edit().putInt("speed", v).apply(); prompter(); }); slide(l, say("Laki ng letra", "Size of the letters"), kept.getInt("size", 26), 18, 44, (v) -> { kept.edit().putInt("size", v).apply(); prompter(); }); slide(l, say("Liwanag", "Brightness"), 0, -10, 10, (v) -> eye.bright(v / 10f));
        choice(l, say("Bilang bago magsimula", "Countdown"), new int[] { 0, 3, 5, 10 }, new String[] { say("Agad", "None"), "3", "5", "10" }, kept.getInt("wait", 3), (v) -> kept.edit().putInt("wait", v).apply()); choice(l, say("Linaw", "Quality"), new int[] { 720, 1080, 2160 }, new String[] { "720p", "1080p", "4K" }, kept.getInt("lines", 1080), (v) -> { kept.edit().putInt("lines", v).apply(); open(); }); choice(l, say("Tunog", "Sound"), new int[] { 1, 0 }, new String[] { say("May mic", "Microphone"), say("Walang tunog", "No sound") }, kept.getBoolean("sound", true) ? 1 : 0, (v) -> kept.edit().putBoolean("sound", v == 1).apply());
    }

    /* ---------- the takes ---------- */

    private void shelf() {
        if (records || counts || takes.isEmpty()) return; LinearLayout l = raise(say("Mga kuha", "Takes")); TextView about = look.text(say("Nasa Gallery na ang mga ito. Piliin ang gagamitin.", "They are in the Gallery already. Choose which to use."), 16, Look.SOFT, look.half); l.addView(about, look.full(2));
        for (int i = 0; i < takes.size(); i++) { Take t = takes.get(i); LinearLayout r = look.row(LinearLayout.HORIZONTAL); r.setGravity(Gravity.CENTER_VERTICAL); r.setPadding(look.px(6), look.px(4), look.px(4), look.px(4)); r.setBackground(look.box(Look.PANEL2, 12, Look.LINE)); CheckBox c = new CheckBox(getContext()); c.setChecked(t.use); c.setText(say("Kuha ", "Take ") + (i + 1) + "   " + Videos.length(t.video.seconds) + "   " + Videos.size(t.video.size)); c.setTextSize(17); c.setTextColor(Look.WHITE); c.setTypeface(look.bold); c.setMinHeight(look.px(50)); c.setOnCheckedChangeListener((v, on) -> t.use = on); r.addView(c, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1)); round(r, "play", say("I-play ang kuha ", "Play take ") + (i + 1), () -> host.play(t.video)); round(r, "trash", say("Burahin ang kuha ", "Delete take ") + (i + 1), () -> host.remove(t.video, () -> { takes.remove(t); lower(); marks(); shelf(); })); l.addView(r, look.full(9)); }
        l.addView(look.button(say("I-edit ng 9 na bot", "Let the 9 bots edit"), true, () -> use(true)), look.full(14)); l.addView(look.button(say("Buksan sa Editor", "Open in the Editor"), false, () -> use(false)), look.full(9)); l.addView(look.button(say("Mag-record pa", "Record more"), false, this::lower), look.full(9));
    }
    private void use(boolean bots) { List<Uri> list = new ArrayList<>(); for (Take t : takes) if (t.use) list.add(t.video.uri); if (list.isEmpty()) return; host.use(list, bots); }

    /* ---------- leaving ---------- */

    private void leave() { if (!back()) host.close(); }
    /** True when there was something to close or to stop first. */
    boolean back() { if (sheet.getVisibility() == VISIBLE) { lower(); return true; } if (counts || records) { press(); return true; } return false; }
    void seen(boolean on) { if (!on && counts) press(); eye.seen(on); }
    void end() { removeCallbacks(tick); prompter.go(false); eye.close(); }

    /** The red button: round, and a square while it records. */
    private final class Shutter extends View {
        private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG); private boolean on, still; Shutter(Context c) { super(c); }
        void set(boolean on, boolean still) { this.on = on; this.still = still; invalidate(); }
        @Override protected void onDraw(Canvas c) { float r = getWidth() / 2f; p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(r * 0.1f); p.setColor(Look.WHITE); c.drawCircle(r, r, r * 0.92f, p); p.setStyle(Paint.Style.FILL); p.setColor(still ? 0xffb8505a : 0xffff3b4e); if (on) c.drawRoundRect(r * 0.6f, r * 0.6f, r * 1.4f, r * 1.4f, r * 0.14f, r * 0.14f, p); else c.drawCircle(r, r, r * 0.76f, p); }
    }
    /** Thirds, to put a face where it looks good. */
    private final class Lines extends View {
        private final Paint p = new Paint(); Lines(Context c) { super(c); p.setColor(0x80ffffff); p.setStrokeWidth(look.px(1)); }
        @Override protected void onDraw(Canvas c) { float w = getWidth(), h = getHeight(); for (int i = 1; i < 3; i++) { c.drawLine(w * i / 3, 0, w * i / 3, h, p); c.drawLine(0, h * i / 3, w, h * i / 3, p); } }
    }
}
