package app.eksena.studio;

import android.content.Context;
import android.content.SharedPreferences;
import android.text.InputFilter;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.inputmethod.EditorInfo;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import org.json.JSONObject;

/** One field that finds everything in the app: tools, recipes, bots, cursors, skills, characters, projects and videos. It needs no internet. */
final class FindPage extends FrameLayout {
    interface Host extends Room.Host { void page(String path); void play(Videos.One v); void wish(String words); }
    private static final class Hit { final String name, kind, more, icon; final int tone; final Runnable act; final String first, rest; int worth; Hit(String name, String kind, String more, String icon, int tone, Runnable act) { this.name = name; this.kind = kind; this.more = more; this.icon = icon; this.tone = tone; this.act = act; first = " " + plain(name); rest = " " + plain(more + " " + kind); } }
    private static final int MOST = 24;
    private final Look look; private final Words words; private final Lists lists; private final Host host; private final LinearLayout out; private final EditText field; private final List<Hit> all = new ArrayList<>(); private final SharedPreferences kept;

    FindPage(Context context, Words words, Lists lists, List<Videos.One> videos, Host host) {
        super(context); this.words = words; this.lists = lists; this.host = host; look = new Look(context); kept = context.getSharedPreferences("find", Context.MODE_PRIVATE); setBackgroundColor(Look.NIGHT); setClickable(true); setDefaultFocusHighlightEnabled(false); gather(videos);
        LinearLayout page = look.row(LinearLayout.VERTICAL); addView(page, Look.fill()); page.addView(look.head("find", Look.BLUE, say("Maghanap", "Find"), say("Bumalik", "Back"), host::close));
        field = new EditText(context); field.setHint(say("Hal. captions, ulan, kalendaryo", "E.g. captions, rain, calendar")); field.setContentDescription(say("Ano ang hinahanap mo?", "What are you looking for?")); field.setTextSize(18); field.setTextColor(Look.WHITE); field.setHintTextColor(0xff8fb0c4); field.setTypeface(look.half); field.setSingleLine(true); field.setInputType(InputType.TYPE_CLASS_TEXT); field.setImeOptions(EditorInfo.IME_ACTION_SEARCH); field.setFilters(new InputFilter[] { new InputFilter.LengthFilter(80) }); field.setBackground(look.box(0xff0a1c30, 26, 0xff1d5276)); field.setPadding(look.px(20), look.px(12), look.px(20), look.px(12)); field.setMinHeight(look.px(52));
        LinearLayout.LayoutParams fp = look.full(10); fp.leftMargin = fp.rightMargin = look.px(16); page.addView(field, fp); field.addTextChangedListener(new android.text.TextWatcher() { public void beforeTextChanged(CharSequence a, int c, int d, int e) { } public void onTextChanged(CharSequence a, int c, int d, int e) { removeCallbacks(later); if (c == 0 && d == 0 && e == 0) return; if (isLaidOut()) postDelayed(later, 160); else draw(); } public void afterTextChanged(android.text.Editable a) { } });
        ScrollView s = new ScrollView(context); s.setVerticalScrollBarEnabled(false); s.setDefaultFocusHighlightEnabled(false); out = look.row(LinearLayout.VERTICAL); out.setPadding(look.px(16), 0, look.px(16), look.px(26)); s.addView(out); page.addView(s, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1)); draw();
    }
    private final Runnable later = this::draw; // not for every letter of a word that is being typed
    private String say(String tl, String en) { return words.say(tl, en); }
    EditText field() { return field; }

    private void add(String name, String kind, String more, String icon, int tone, Runnable act) { if (!name.isEmpty()) all.add(new Hit(name, kind, more, icon, tone, act)); }
    private static String both(JSONObject o, String key) { return o.optJSONArray(key) == null ? "" : o.optJSONArray(key).optString(0) + " " + o.optJSONArray(key).optString(1); }
    private void gather(List<Videos.One> videos) {
        for (String[] t : Shell.TOOLS) add(say(t[2], t[3]), say("Gamit", "Tool"), t[2] + " " + t[3] + " " + t[4] + " " + t[5], t[0], Look.tone(t[0]), () -> host.page(t[1]));
        for (JSONObject o : lists.characters()) add(o.optString("name"), say("Tauhan", "Character"), "tauhan character", "characters", Look.tone("characters"), () -> host.open("nodes.html#tauhan=" + o.optString("id")));
        for (JSONObject o : lists.projects()) add(o.optString("name"), "Project", "project", "projects", Look.tone("projects"), () -> host.project(o));
        for (Videos.One v : videos) add(Videos.bare(v.name), "Video", Videos.bare(v.name).replace('-', ' '), "videos", Look.BLUE, () -> host.play(v));
        for (JSONObject o : lists.of("goals")) add(lists.text(o, "name"), "Editor", both(o, "name") + " " + both(o, "about"), "editor", Look.tone("editor"), () -> host.pick(false, Room.EDITOR, "goal:" + o.optString("id")));
        for (JSONObject o : lists.of("templates")) add(lists.text(o, "name"), "Template", both(o, "name") + " " + both(o, "about") + " " + o.optString("group"), "all", Look.parse("#f2b84b"), () -> host.pick(false, Room.EDITOR, "tpl:" + o.optString("id")));
        for (JSONObject o : lists.of("starts")) add(lists.text(o, "name"), "Photo", both(o, "name") + " " + both(o, "about"), "photo", Look.tone("photo"), () -> host.pick(true, "/photo.html#simula=" + o.optString("id"), ""));
        for (JSONObject o : lists.of("rooms")) add(lists.text(o, "name"), "YouTube", both(o, "name"), "youtube", Look.tone("youtube"), () -> host.open("youtube.html#room=" + o.optString("id")));
        for (JSONObject o : lists.of("recipes")) add(lists.text(o, "name"), say("Ayos sa Nodes", "Recipe in Nodes"), both(o, "name"), "nodes", Look.tone("nodes"), () -> host.open("nodes.html#ayos=" + o.optString("id")));
        for (JSONObject o : lists.of("staff")) add(lists.text(o, "name"), "Bot", both(o, "name") + " " + both(o, "about"), "office", Look.tone("office"), () -> host.open("office.html#bot=" + o.optString("id")));
        for (JSONObject o : lists.of("cursors")) add(lists.text(o, "name"), "AI cursor", both(o, "name") + " " + both(o, "about"), "live", Look.parse(o.optString("tone")), () -> host.room("cursor:" + o.optString("id")));
        for (JSONObject o : lists.of("skills")) { int tone = Look.tone("editor"); String by = ""; for (JSONObject c : lists.of("cursors")) if (c.optString("id").equals(o.optString("by"))) { tone = Look.parse(c.optString("tone")); by = lists.text(c, "name"); } add(lists.text(o, "name"), "Skill: " + by, both(o, "name") + " " + by, "star", tone, () -> host.pick(false, Room.EDITOR, "skill:" + o.optString("id"))); }
    }
    static String plain(String t) { return Normalizer.normalize(t.toLowerCase(Locale.ROOT), Normalizer.Form.NFD).replaceAll("\\p{M}", "").replaceAll("[^\\p{L}\\p{N}]+", " ").trim(); }
    /** Every word has to be there; what begins with it comes first, and a name counts more than what is told about it. */
    private List<Hit> found(String typed) {
        List<Hit> hits = new ArrayList<>(); String[] w = plain(typed).split(" "); if (w[0].isEmpty()) return hits;
        for (Hit h : all) { String name = h.first, more = h.rest; int worth = 0; for (String one : w) { int n = name.contains(" " + one) ? 9 : name.contains(one) && one.length() > 2 ? 5 : more.contains(" " + one) ? 3 : 0; if (n == 0) { worth = 0; break; } worth += n; } if (worth == 0) continue; if (name.startsWith(" " + w[0])) worth += 4; if (name.trim().equals(plain(typed))) worth += 9; h.worth = worth; hits.add(h); }
        Collections.sort(hits, (a, b) -> b.worth - a.worth); return hits;
    }
    private void chips(String[] list) { LinearLayout r = null; int width = 0, room = look.px(328); if (getWidth() > 0) room = getWidth() - look.px(32); for (String t : list) { TextView c = look.text(t, 16, Look.WHITE, look.half); c.setGravity(Gravity.CENTER); c.setMinHeight(look.px(46)); c.setPadding(look.px(17), 0, look.px(17), 0); c.setBackground(look.pressed(look.box(Look.PANEL2, 23, 0), 23)); look.tap(c, () -> { field.setText(t); field.setSelection(field.length()); removeCallbacks(later); draw(); }); c.measure(0, 0); int w = c.getMeasuredWidth() + look.px(8); if (r == null || width + w > room) { r = look.row(LinearLayout.HORIZONTAL); out.addView(r, look.full(r == null && width == 0 ? 11 : 8)); width = 0; } width += w; LinearLayout.LayoutParams p = Look.line(ViewGroup.LayoutParams.WRAP_CONTENT, look.px(46)); p.rightMargin = look.px(8); r.addView(c, p); } }
    private void title(String t) { TextView h = look.text(t, 19, Look.WHITE, look.bold); h.setAccessibilityHeading(true); out.addView(h, look.full(22)); }
    private void remember(String t) { t = t.trim(); if (t.length() < 2) return; List<String> was = past(); String now = t; was.removeIf((x) -> x.equalsIgnoreCase(now)); was.add(0, now); kept.edit().putString("past", String.join("\n", was.subList(0, Math.min(6, was.size())))).apply(); }
    private List<String> past() { String p = kept.getString("past", ""); return p.isEmpty() ? new ArrayList<>() : new ArrayList<>(Arrays.asList(p.split("\n"))); }
    private void draw() {
        out.removeAllViews(); String typed = field.getText().toString().trim();
        if (plain(typed).isEmpty()) { List<String> past = past(); if (!past.isEmpty()) { title(say("Huli mong hinanap", "Your last searches")); chips(past.toArray(new String[0])); } title(say("Subukan", "Try")); chips(words.english() ? new String[] { "captions", "thumbnail", "rain", "story", "calendar", "characters", "flop", "voice" } : new String[] { "captions", "thumbnail", "ulan", "kuwento", "kalendaryo", "tauhan", "flop", "boses" }); TextView n = look.text(all.size() + say(" ang puwedeng hanapin dito, kahit offline.", " things can be found here, also offline."), 16, Look.SOFT, look.half); out.addView(n, look.full(22)); return; }
        List<Hit> hits = found(typed); if (!hits.isEmpty()) { title(hits.size() + say(hits.size() == 1 ? " nakita" : " ang nakita", " found")); LinearLayout g = look.row(LinearLayout.VERTICAL); g.setBackground(look.box(Look.PANEL, 16, 0)); out.addView(g, look.full(11)); for (Hit h : hits.subList(0, Math.min(MOST, hits.size()))) { LinearLayout r = look.row(LinearLayout.HORIZONTAL); r.setGravity(Gravity.CENTER_VERTICAL); r.setMinimumHeight(look.px(62)); r.setPadding(look.px(12), look.px(9), look.px(12), look.px(9)); r.setBackground(look.pressed(null, 12)); r.addView(look.badge(h.icon, h.tone, 40), Look.line(look.px(40), look.px(40))); LinearLayout t = look.row(LinearLayout.VERTICAL); t.setPadding(look.px(14), 0, 0, 0); TextView n = look.text(h.name, 17.5f, Look.WHITE, look.bold); n.setMaxLines(2); n.setEllipsize(android.text.TextUtils.TruncateAt.END); t.addView(n); TextView k = look.text(h.kind, 15, Look.SOFT, look.half); k.setPadding(0, look.px(3), 0, 0); t.addView(k); r.addView(t, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1)); r.addView(look.icon("next", 0xff5d7e97, 18), Look.line(look.px(20), look.px(24))); look.tap(r, () -> { remember(typed); h.act.run(); }); g.addView(r); } }
        else { title(say("Walang ganyan sa app", "Nothing like that in the app")); TextView n = look.text(say("Puwede mo pa rin itong gawing video.", "You can still make it a video."), 16.5f, Look.SOFT, look.half); out.addView(n, look.full(5)); }
        if (typed.length() > 2) out.addView(look.button(say("Gumawa ng video tungkol dito", "Make a video about this"), hits.isEmpty(), () -> { remember(typed); host.wish(typed); }), look.full(16));
    }
}
