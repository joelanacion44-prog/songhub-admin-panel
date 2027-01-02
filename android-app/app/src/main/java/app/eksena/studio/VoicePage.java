package app.eksena.studio;

import android.content.Context;
import android.content.res.ColorStateList;
import android.text.InputFilter;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.SeekBar;
import android.widget.TextView;
import java.util.List;

/** Text to speech as a native screen: words, a voice of the phone, how fast and how high, then listen, save or share. */
final class VoicePage extends FrameLayout {
    interface Host { void close(); void save(String text, boolean share); void get(); }
    private final Look look; private final Words words; private final Voice voice; private final Host host; private final EditText field; private final LinearLayout voices; private final TextView hear, note, count;

    VoicePage(Context context, Words words, Voice voice, String text, Host host) {
        super(context); this.words = words; this.voice = voice; this.host = host; look = new Look(context); setBackgroundColor(Look.NIGHT); setClickable(true); setDefaultFocusHighlightEnabled(false); LinearLayout all = look.row(LinearLayout.VERTICAL); addView(all, Look.fill());
        LinearLayout top = look.head("voice", "Text to speech", say("Bumalik", "Back"), host::close); top.addView(look.text("Offline", 15, 0xff6fe3b0, look.bold)); all.addView(top, Look.line(ViewGroup.LayoutParams.MATCH_PARENT, look.px(58)));
        ScrollView s = new ScrollView(context); s.setVerticalScrollBarEnabled(false); s.setDefaultFocusHighlightEnabled(false); LinearLayout l = look.row(LinearLayout.VERTICAL); l.setPadding(look.px(16), look.px(14), look.px(16), look.px(22)); s.addView(l); all.addView(s, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1));
        field = new EditText(context); field.setHint(say("Isulat o i-paste ang babasahin", "Write or paste what to read")); field.setText(text); field.setTextSize(17.5f); field.setTextColor(Look.WHITE); field.setHintTextColor(0xff8fb0c4); field.setTypeface(look.half); field.setGravity(Gravity.TOP); field.setMinLines(6); field.setMaxLines(12); field.setLineSpacing(0, 1.2f); field.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES); field.setFilters(new InputFilter[] { new InputFilter.LengthFilter(3900) }); field.setBackground(look.box(Look.PANEL, 14, Look.LINE)); field.setPadding(look.px(16), look.px(13), look.px(16), look.px(13)); l.addView(field, look.full(0));
        count = look.text("", 14.5f, Look.SOFT, look.half); l.addView(count, look.full(7)); field.addTextChangedListener(new android.text.TextWatcher() { public void beforeTextChanged(CharSequence a, int c, int d, int e) { } public void onTextChanged(CharSequence a, int c, int d, int e) { counted(); } public void afterTextChanged(android.text.Editable a) { } }); counted();
        LinearLayout r = look.row(LinearLayout.HORIZONTAL); hear = look.button("", true, this::listen); r.addView(hear, new LinearLayout.LayoutParams(0, look.px(50), 1)); l.addView(r, look.full(12)); LinearLayout r2 = look.row(LinearLayout.HORIZONTAL); r2.addView(look.button(say("I-save ang audio", "Save the audio"), false, () -> out(false)), new LinearLayout.LayoutParams(0, look.px(50), 1)); LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(0, look.px(50), 1); p.leftMargin = look.px(9); r2.addView(look.button(say("I-share", "Share"), false, () -> out(true)), p); l.addView(r2, look.full(9)); note = look.text("", 16, Look.GOLD, look.half); note.setLineSpacing(0, 1.15f); note.setVisibility(GONE); note.setAccessibilityLiveRegion(ACCESSIBILITY_LIVE_REGION_POLITE); l.addView(note, look.full(11));
        slide(l, say("Bilis", "Speed"), voice.speed(), 60, 180, voice::speed); slide(l, say("Taas ng boses", "Pitch"), voice.pitch(), 60, 150, voice::pitch); TextView h = look.text(say("Boses", "Voice"), 20, Look.WHITE, look.bold); h.setAccessibilityHeading(true); l.addView(h, look.full(20)); voices = look.row(LinearLayout.VERTICAL); l.addView(voices); drawHear(); voice.ready(this::drawVoices);
    }
    private String say(String tl, String en) { return words.say(tl, en); }
    private void counted() { String t = field.getText().toString().trim(); int n = t.isEmpty() ? 0 : t.split("\\s+").length; int s = Math.round(n / 2.4f * 100 / voice.speed()); count.setText(n == 0 ? say("Binabasa ng sariling boses ng phone mo. Libre at hindi kailangan ng internet.", "Read by the voice of your phone. Free, and no internet needed.") : n + say(n == 1 ? " salita, mga " : " na salita, mga ", n == 1 ? " word, about " : " words, about ") + (s < 60 ? s + say(" segundo", " seconds") : s / 60 + " min " + s % 60 + " s")); }
    void tell(String text) { note.setText(text); note.setVisibility(text.isEmpty() ? GONE : VISIBLE); }
    private void drawHear() { hear.setText(voice.reads() ? say("Itigil", "Stop") : say("Pakinggan", "Listen")); }
    private void listen() { if (voice.reads()) { voice.stop(); return; } String t = field.getText().toString().trim(); if (t.isEmpty()) { field.requestFocus(); return; } tell(""); voice.read(ChatPage.bare(t), (wrong) -> { drawHear(); if (wrong != null && !wrong.isEmpty()) tell(wrong); }); drawHear(); }
    private void out(boolean share) { String t = field.getText().toString().trim(); if (t.isEmpty()) { field.requestFocus(); return; } tell(say("Ginagawa ang audio…", "Making the audio…")); host.save(ChatPage.bare(t), share); }
    private interface Set { void to(int n); }
    private void slide(LinearLayout to, String name, int now, int from, int until, Set set) { LinearLayout r = look.row(LinearLayout.HORIZONTAL); r.addView(look.text(name, 18, Look.WHITE, look.bold), new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1)); TextView v = look.text(now + "%", 17, Look.BLUE, look.bold); r.addView(v); to.addView(r, look.full(18)); SeekBar s = new SeekBar(getContext()); s.setMax((until - from) / 2); s.setProgress((now - from) / 2); s.setContentDescription(name); s.setProgressTintList(ColorStateList.valueOf(Look.BLUE)); s.setThumbTintList(ColorStateList.valueOf(Look.WHITE)); s.setProgressBackgroundTintList(ColorStateList.valueOf(0xff4a7a96)); s.setMinimumHeight(look.px(44)); s.setPadding(look.px(10), look.px(10), look.px(10), look.px(10)); s.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() { public void onProgressChanged(SeekBar b, int n, boolean me) { set.to(from + n * 2); v.setText(from + n * 2 + "%"); counted(); } public void onStartTrackingTouch(SeekBar b) { } public void onStopTrackingTouch(SeekBar b) { } }); to.addView(s, look.full(2)); }
    void drawVoices() {
        voices.removeAllViews(); List<Voice.One> list = voice.voices(); if (!voice.hasTagalog()) { LinearLayout w = look.row(LinearLayout.VERTICAL); w.setPadding(look.px(14), look.px(12), look.px(14), look.px(12)); w.setBackground(look.box(0xff241c0c, 12, 0xff8a6a2c)); TextView t = look.text(say("Wala pang Filipino na boses ang phone. I-download ito nang isang beses habang may internet, tapos gagana na offline. Piliin ang Filipino (Pilipinas).", "The phone has no Filipino voice yet. Download it once while you have internet, then it works offline. Choose Filipino (Philippines)."), 16, 0xffffe9c2, look.half); t.setLineSpacing(0, 1.15f); w.addView(t); LinearLayout.LayoutParams p = look.full(11); w.addView(look.button(say("Kumuha ng boses", "Get the voice"), true, host::get), p); voices.addView(w, look.full(10)); }
        int tl = 0, en = 0; for (Voice.One v : list) { boolean now = v.id.equals(voice.chosen()); int n = v.tagalog ? ++tl : ++en; if (!v.tagalog && en > 6) continue; LinearLayout r = look.row(LinearLayout.HORIZONTAL); r.setGravity(Gravity.CENTER_VERTICAL); r.setMinimumHeight(look.px(54)); r.setPadding(look.px(14), look.px(7), look.px(14), look.px(7)); r.setBackground(look.pressed(look.box(now ? 0xff0d3350 : Look.PANEL, 12, now ? Look.BLUE : Look.LINE), 12)); TextView t = look.text((v.tagalog ? "Filipino " : "English ") + n, 17.5f, Look.WHITE, look.bold); r.addView(t, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1)); r.addView(look.text(v.net ? say("Kailangan ng internet", "Needs internet") : "Offline", 15, v.net ? Look.GOLD : 0xff6fe3b0, look.half)); r.setSelected(now); look.tap(r, () -> { voice.choose(now ? "" : v.id); drawVoices(); if (!now) { voice.read(v.tagalog ? "Ganito ang magiging tunog ng boses ko sa video." : "This is how my voice will sound in the video.", (wrong) -> { drawHear(); if (wrong != null && !wrong.isEmpty()) tell(wrong); }); drawHear(); } }); voices.addView(r, look.full(8)); }
        if (list.isEmpty() && !voice.there()) tell(say("Walang Text to speech ang phone na ito. I-install ang Speech Recognition & Synthesis ng Google sa Play Store.", "This phone has no text to speech. Install Speech Recognition & Synthesis by Google from the Play Store."));
    }
    void end() { voice.stop(); }
}
