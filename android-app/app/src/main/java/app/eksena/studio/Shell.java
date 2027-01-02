package app.eksena.studio;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Outline;
import android.os.Handler;
import android.os.Looper;
import android.text.InputFilter;
import android.text.InputType;
import android.util.LruCache;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.ViewOutlineProvider;
import android.view.inputmethod.EditorInfo;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** The native screens: Home with Jarvis, the videos on this phone, and all tools, with a bar below. They are there at once and need no internet. */
final class Shell extends FrameLayout {
    interface Host { void page(String path); void wish(String words); void back(); void play(Videos.One v); void share(Videos.One v); void edit(Videos.One v); void remove(Videos.One v, Runnable then); }
    static final String[][] TOOLS = {
        { "nodes", "nodes.html", "Nodes", "Nodes", "Pagkabitin ang mga hakbang ng video", "Connect the steps of a video" }, { "live", "live.html", "Live editor", "Live editor", "9 na bot ang mag-e-edit ng video mo", "9 bots edit your video" }, { "office", "office.html", "Mga bot", "Bots", "Opisina ng mga AI na gumagawa", "The office of the AIs at work" }, { "editor", "index.html#editor", "Editor", "Editor", "Ikaw mismo ang mag-e-edit", "Edit by yourself" },
        { "chat", "chat.html", "AI chat", "AI chat", "Ideya, script at title", "Ideas, scripts and titles" }, { "photo", "photo.html", "Photo", "Photo", "Larawan, thumbnail at collage", "Pictures, thumbnails, collages" }, { "projects", "projects.html", "Mga project", "Projects", "Lahat ng na-edit mo", "Everything you edited" }, { "record", "record.html", "Mag-record", "Record", "Camera na may binabasang script", "Camera with a script to read" },
        { "voice", "native:voice", "Text to speech", "Text to speech", "Babasahin ng phone ang script mo, kahit offline", "The phone reads your script, also offline" }, { "night", "box.html", "24/7", "24/7", "Nag-e-edit kahit patay ang phone", "Edits even when the phone is off" }, { "calendar", "calendar.html", "Kalendaryo", "Calendar", "Mga ideya at post sa isang buwan", "Ideas and posts of a month" }, { "youtube", "youtube.html", "YouTube", "YouTube", "Views at numbers ng channel mo", "Views and numbers of your channel" }, { "inbox", "inbox.html", "Inbox", "Inbox", "Mga comment, chat at post", "Comments, chats and posts" },
        { "profile", "profile.html", "Profile", "Profile", "Account mo at pag-sign in", "Your account and signing in" }, { "control", "control.html", "Control", "Control", "Mga user, device at mapa", "Users, devices and the map" }, { "security", "security.html", "Security", "Security", "Alarma at mga kandado", "Alarm and locks" }, { "settings", "settings.html", "Settings", "Settings", "Mga account at karaniwang ayos", "Accounts and usual choices" }, { "setup", "setup.html", "Setup", "Setup", "Phone, computer at koneksiyon", "Phone, computer, connections" }, { "home", "index.html", "Buong Home", "Full Home", "Gumawa ng account ng user, mapa", "Make accounts for users, the map" },
    };
    /** What these show comes from the server; all others work without internet too. */
    static final java.util.Set<String> ONLINE = new java.util.HashSet<>(java.util.Arrays.asList("night", "calendar", "youtube", "inbox", "profile", "control", "security", "settings"));
    private boolean online = true;
    void net(boolean now) { if (online == now) return; online = now; draw(); }
    private final Look look; private final Words words; private final Host host; private final Videos videos; private final FrameLayout body; private final LinearLayout bar; private final Map<String, LinearLayout> tabs = new LinkedHashMap<>(); private final Handler ui = new Handler(Looper.getMainLooper()); private final ExecutorService work = Executors.newFixedThreadPool(2); private final LruCache<String, Bitmap> pictures = new LruCache<String, Bitmap>(24 << 20) { @Override protected int sizeOf(String k, Bitmap b) { return b.getByteCount(); } };
    private String tab = "home"; private List<Videos.One> list = new ArrayList<>(); private JarvisView jarvis; private String doing = ""; private String openPage = ""; private boolean working = false; private int turn = 0;

    Shell(Context context, Words words, Host host) {
        super(context); this.words = words; this.host = host; look = new Look(context); videos = new Videos(context); setBackgroundColor(Look.NIGHT); setClickable(true); setMotionEventSplittingEnabled(false); setDefaultFocusHighlightEnabled(false);
        LinearLayout all = look.row(LinearLayout.VERTICAL); addView(all, Look.fill()); body = new FrameLayout(context); all.addView(body, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1)); bar = look.row(LinearLayout.HORIZONTAL); bar.setBackgroundColor(0xff051120); all.addView(bar, Look.line(ViewGroup.LayoutParams.MATCH_PARENT, look.px(64))); draw();
    }
    private String say(String tl, String en) { return words.say(tl, en); }
    String tab() { return tab; }
    void show(String name) { tab = name; draw(); refresh(); }
    void close() { work.shutdownNow(); }
    /** What goes on in the pages: which one is open, and whether a video is being made there. */
    void state(String page, boolean busy, String text) { if (page.equals(openPage) && busy == working && text.equals(doing)) return; boolean same = page.equals(openPage) && busy == working; openPage = page; working = busy; doing = text; if (same && doingLine != null) { doingLine.setText(text); return; } if (tab.equals("home")) draw(); }
    void refresh() { int mine = ++turn; work.execute(() -> { List<Videos.One> now = videos.all(); ui.post(() -> { if (mine != turn) return; if (marks(now).equals(marks(list))) return; list = now; if (!tab.equals("all")) draw(); }); }); } // what is the same is not drawn again: a press on it would be lost
    private static String marks(List<Videos.One> l) { StringBuilder b = new StringBuilder(); for (Videos.One v : l) b.append(v.uri).append(v.size).append(v.name).append('|'); return b.toString(); }

    /* ---------- the bar and the screens ---------- */

    private TextView doingLine; private EditText field; private String typed = "";
    void draw() {
        if (field != null) typed = field.getText().toString(); int at = body.getChildCount() > 0 && body.getChildAt(0) instanceof ScrollView && tab.equals(body.getTag()) ? body.getChildAt(0).getScrollY() : 0; body.removeAllViews(); body.setTag(tab); doingLine = null; field = null; jarvis = null;
        ScrollView s = new ScrollView(getContext()); s.setVerticalScrollBarEnabled(false); s.setDefaultFocusHighlightEnabled(false); s.setFillViewport(true); LinearLayout l = look.row(LinearLayout.VERTICAL); l.setPadding(look.px(16), look.px(10), look.px(16), look.px(22)); s.addView(l); body.addView(s, Look.fill()); if (tab.equals("videos")) films(l); else if (tab.equals("all")) tools(l); else home(l); if (at > 0) s.post(() -> s.scrollTo(0, at)); bar();
    }
    private String barNow = "";
    private void bar() {
        String now_ = tab + words.english(); if (now_.equals(barNow)) return; barNow = now_; bar.removeAllViews(); tabs.clear(); for (String[] t : new String[][] { { "home", "home", "Home", "Home" }, { "make", "bots", "Gumawa", "Create" }, { "videos", "videos", "Mga video", "Videos" }, { "all", "all", "Lahat", "All" } }) {
            boolean now = t[0].equals(tab); LinearLayout b = look.row(LinearLayout.VERTICAL); b.setGravity(Gravity.CENTER); int c = now ? Look.BLUE : Look.SOFT; b.addView(look.icon(t[1], c, 24), Look.line(look.px(30), look.px(26))); TextView name = look.text(say(t[2], t[3]), 14, c, look.bold); b.addView(name, Look.line(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT)); b.setBackground(look.pressed(look.box(0, 0, 0), 0)); b.setSelected(now); b.setContentDescription(say(t[2], t[3])); look.tap(b, () -> { if (t[0].equals("make")) host.page("nodes.html"); else show(t[0]); }); bar.addView(b, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, 1)); tabs.put(t[0], b); }
    }
    private void head(LinearLayout to, String title, String more, Runnable act) { LinearLayout r = look.row(LinearLayout.HORIZONTAL); r.setGravity(Gravity.CENTER_VERTICAL); TextView t = look.text(title, 22, Look.WHITE, look.bold); t.setAccessibilityHeading(true); r.addView(t, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1)); if (more != null) { TextView m = look.text(more, 16, Look.BLUE, look.bold); m.setGravity(Gravity.CENTER); m.setPadding(look.px(10), 0, 0, 0); m.setMinHeight(look.px(44)); look.tap(m, act); r.addView(m); } to.addView(r, look.full(18)); }

    private void home(LinearLayout to) {
        LinearLayout top = look.row(LinearLayout.HORIZONTAL); top.setGravity(Gravity.CENTER_VERTICAL); ImageView logo = new ImageView(getContext()); logo.setImageResource(R.mipmap.icon_front); round(logo, 9); top.addView(logo, Look.line(look.px(36), look.px(36))); TextView name = look.text("Eksena", 25, Look.WHITE, look.bold); name.setPadding(look.px(11), 0, 0, 0); top.addView(name, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1)); ImageView me = look.icon("profile", Look.WHITE, 25); me.setBackground(look.pressed(look.box(Look.PANEL, 24, Look.LINE), 24)); me.setContentDescription("Profile"); look.tap(me, () -> host.page("profile.html")); top.addView(me, Look.line(look.px(48), look.px(48))); to.addView(top);
        jarvis = new JarvisView(getContext()); jarvis.busy(working); to.addView(jarvis, Look.line(ViewGroup.LayoutParams.MATCH_PARENT, look.px(218))); if (still >= 0) jarvis.fixed = still;
        int h = Calendar.getInstance().get(Calendar.HOUR_OF_DAY); String hello = h < 11 ? say("Magandang umaga.", "Good morning.") : h < 13 ? say("Magandang tanghali.", "Good day.") : h < 18 ? say("Magandang hapon.", "Good afternoon.") : say("Magandang gabi.", "Good evening."); TextView g = look.text(working ? say("Ginagawa ko na ang video mo.", "I am making your video.") : hello + " " + say("Ano ang gagawin natin?", "What shall we make?"), 20, Look.WHITE, look.bold); g.setGravity(Gravity.CENTER); to.addView(g, look.full(4));
        if (!online) { TextView o = look.text(say("Offline. Gumagana pa rin ang Editor, Live editor, Photo, Record, mga project at AI chat.", "Offline. Editor, Live editor, Photo, Record, projects and AI chat still work."), 15.5f, 0xffffe9c2, look.half); o.setLineSpacing(0, 1.15f); o.setPadding(look.px(14), look.px(11), look.px(14), look.px(11)); o.setBackground(look.box(0xff241c0c, 12, 0xff8a6a2c)); to.addView(o, look.full(12)); }
        if (!openPage.isEmpty()) { LinearLayout c = look.row(LinearLayout.HORIZONTAL); c.setGravity(Gravity.CENTER_VERTICAL); c.setPadding(look.px(15), look.px(10), look.px(10), look.px(10)); c.setBackground(look.pressed(look.box(working ? 0xff2a2110 : Look.PANEL, 12, working ? 0xff8a6a2c : Look.LINE), 12)); LinearLayout w = look.row(LinearLayout.VERTICAL); w.addView(look.text(working ? say("Gumagawa ngayon", "Working now") : say("Bumalik sa ginagawa mo", "Back to what you were doing"), 14.5f, working ? Look.GOLD : Look.SOFT, look.half)); doingLine = look.text(working && !doing.isEmpty() ? doing : nameOf(openPage, words.english()), 18, Look.WHITE, look.bold); doingLine.setPadding(0, look.px(3), 0, 0); w.addView(doingLine); c.addView(w, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1)); c.addView(look.icon("go", working ? Look.GOLD : Look.BLUE, 24), Look.line(look.px(40), look.px(40))); look.tap(c, host::back); to.addView(c, look.full(14)); }
        LinearLayout ask = look.row(LinearLayout.HORIZONTAL); ask.setGravity(Gravity.CENTER_VERTICAL); field = new EditText(getContext()); field.setTextSize(17); field.setTextColor(Look.WHITE); field.setHintTextColor(0xff8fb0c4); field.setHint(say("Tungkol saan ang video?", "What is the video about?")); field.setTypeface(look.half); field.setMaxLines(4); field.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES | InputType.TYPE_TEXT_FLAG_AUTO_CORRECT); field.setHorizontallyScrolling(false); field.setImeOptions(EditorInfo.IME_ACTION_GO); field.setFilters(new InputFilter[] { new InputFilter.LengthFilter(300) }); field.setBackground(look.box(Look.PANEL, 26, Look.LINE)); field.setPadding(look.px(19), look.px(12), look.px(15), look.px(12)); field.setMinHeight(look.px(52)); field.setText(typed); field.setContentDescription(say("Utos kay Jarvis", "Order for Jarvis"));
        Runnable go = () -> { String t = field.getText().toString().trim(); if (t.isEmpty()) { field.requestFocus(); return; } typed = ""; field.setText(""); host.wish(t); }; field.setOnEditorActionListener((v, id, e) -> { if (id != EditorInfo.IME_ACTION_GO && (e == null || e.getAction() != android.view.KeyEvent.ACTION_DOWN)) return false; go.run(); return true; });
        ask.addView(field, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1)); TextView make = look.button(say("Gawin", "Make"), true, go); LinearLayout.LayoutParams mp = Look.line(ViewGroup.LayoutParams.WRAP_CONTENT, look.px(52)); mp.leftMargin = look.px(9); make.setBackground(look.pressed(look.box(Look.BLUE, 26, 0), 26)); ask.addView(make, mp); to.addView(ask, look.full(14));
        LinearLayout row = null; for (int i = 0; i < 8; i++) { if (i % 4 == 0) { row = look.row(LinearLayout.HORIZONTAL); to.addView(row, look.full(i == 0 ? 18 : 9)); } String[] t = TOOLS[i]; LinearLayout b = look.row(LinearLayout.VERTICAL); b.setGravity(Gravity.CENTER); b.setPadding(look.px(2), look.px(12), look.px(2), look.px(11)); b.setBackground(look.pressed(look.box(Look.PANEL, 12, Look.LINE), 12)); b.addView(look.icon(t[0], Look.BLUE, 27), Look.line(look.px(34), look.px(32))); TextView n = look.text(say(t[2], t[3]), 13.5f, Look.WHITE, look.bold); n.setGravity(Gravity.CENTER); n.setMaxLines(1); n.setPadding(0, look.px(7), 0, 0); b.addView(n); look.tap(b, () -> host.page(t[1])); LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1); if (i % 4 > 0) p.leftMargin = look.px(8); row.addView(b, p); }
        if (!list.isEmpty()) { head(to, say("Mga huling video", "Latest videos"), say("Lahat", "All"), () -> show("videos")); LinearLayout r = look.row(LinearLayout.HORIZONTAL); for (int i = 0; i < 3; i++) { LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1); if (i > 0) p.leftMargin = look.px(9); if (i < list.size()) r.addView(film(list.get(i), false), p); else r.addView(new View(getContext()), p); } to.addView(r, look.full(8)); }
    }
    static String nameOf(String path, boolean english) { int n = english ? 3 : 2; for (String[] t : TOOLS) if (t[1].equals(path)) return t[n]; String bare = path.split("#")[0]; for (String[] t : TOOLS) if (t[1].split("#")[0].equals(bare)) return t[n]; return "Eksena"; }

    private void tools(LinearLayout to) {
        head(to, say("Lahat ng gamit", "All tools"), null, null); for (int i = 0; i < TOOLS.length; i++) { String[] t = TOOLS[i]; LinearLayout r = look.row(LinearLayout.HORIZONTAL); r.setGravity(Gravity.CENTER_VERTICAL); r.setMinimumHeight(look.px(64)); r.setPadding(look.px(13), look.px(9), look.px(12), look.px(9)); r.setBackground(look.pressed(look.box(Look.PANEL, 12, Look.LINE), 12)); r.addView(look.icon(t[0], Look.BLUE, 26), Look.line(look.px(38), look.px(38))); LinearLayout w = look.row(LinearLayout.VERTICAL); w.setPadding(look.px(13), 0, 0, 0); w.addView(look.text(say(t[2], t[3]), 18, Look.WHITE, look.bold)); boolean far = !online && ONLINE.contains(t[0]); TextView a = look.text(far ? say("Kailangan ng internet", "Needs internet") : say(t[4], t[5]), 15, far ? Look.GOLD : Look.SOFT, look.half); a.setPadding(0, look.px(3), 0, 0); w.addView(a); r.addView(w, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1)); look.tap(r, () -> host.page(t[1])); to.addView(r, look.full(i == 0 ? 12 : 8)); }
    }

    private void films(LinearLayout to) {
        head(to, say("Mga video ko", "My videos"), null, null); TextView about = look.text(list.isEmpty() ? say("Dito lalabas ang mga video na ise-save mo sa app na ito. Nasa Gallery rin ang mga ito.", "The videos that you save in this app appear here. They are in the Gallery too.") : list.size() + say(" na video sa phone na ito", list.size() == 1 ? " video on this phone" : " videos on this phone"), 16, Look.SOFT, look.half); about.setLineSpacing(0, 1.15f); to.addView(about, look.full(5));
        if (list.isEmpty()) { to.addView(look.button(say("Gumawa ng video", "Make a video"), true, () -> host.page("nodes.html")), look.full(18)); return; }
        for (int i = 0; i < list.size(); i += 2) { LinearLayout r = look.row(LinearLayout.HORIZONTAL); for (int k = 0; k < 2; k++) { LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1); if (k > 0) p.leftMargin = look.px(12); r.addView(i + k < list.size() ? film(list.get(i + k), true) : new View(getContext()), p); } to.addView(r, look.full(i == 0 ? 16 : 18)); }
    }
    private View film(Videos.One v, boolean large) {
        LinearLayout c = look.row(LinearLayout.VERTICAL); FrameLayout f = new FrameLayout(getContext()) { @Override protected void onMeasure(int w, int h) { super.onMeasure(w, MeasureSpec.makeMeasureSpec(MeasureSpec.getSize(w) * 4 / 3, MeasureSpec.EXACTLY)); } }; f.setBackgroundColor(Look.PANEL2); round(f, 10); ImageView p = new ImageView(getContext()); p.setScaleType(ImageView.ScaleType.CENTER_CROP); f.addView(p, Look.fill()); String key = v.uri + ":" + v.size; Bitmap got = pictures.get(key); if (got != null) p.setImageBitmap(got); else work.execute(() -> { Bitmap b = videos.picture(v); if (b == null) return; pictures.put(key, b); ui.post(() -> p.setImageBitmap(b)); });
        TextView time = look.text(Videos.length(v.seconds), 14, Look.WHITE, look.bold); time.setPadding(look.px(7), look.px(3), look.px(7), look.px(3)); time.setBackground(look.box(0xcc02060d, 6, 0)); FrameLayout.LayoutParams tp = new FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM | Gravity.END); tp.setMargins(0, 0, look.px(7), look.px(7)); f.addView(time, tp); f.setForeground(look.pressed(null, 10)); f.setContentDescription(say("I-play: ", "Play: ") + v.name); look.tap(f, () -> host.play(v)); c.addView(f, Look.line(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        if (large) { TextView n = look.text(v.name.replaceAll("\\.[A-Za-z0-9]{2,4}$", ""), 16, Look.WHITE, look.bold); n.setMaxLines(2); n.setEllipsize(android.text.TextUtils.TruncateAt.END); c.addView(n, look.full(8)); c.addView(look.text(android.text.format.DateUtils.getRelativeTimeSpanString(v.at * 1000, System.currentTimeMillis(), 60000) + "  " + Videos.size(v.size), 14, Look.SOFT, look.half), look.full(4)); LinearLayout r = look.row(LinearLayout.HORIZONTAL); small(r, "share", say("I-share", "Share"), Look.WHITE, () -> host.share(v)); small(r, "office", say("Ipa-edit sa mga bot", "Let the bots edit it"), Look.WHITE, () -> host.edit(v)); small(r, "trash", say("Burahin", "Delete"), Look.BAD, () -> host.remove(v, this::refresh)); c.addView(r, look.full(8)); } return c;
    }
    private void small(LinearLayout to, String icon, String name, int colour, Runnable act) { ImageView b = look.icon(icon, colour, 22); b.setBackground(look.pressed(look.box(Look.PANEL2, 9, Look.LINE), 9)); b.setContentDescription(name); b.setTooltipText(name); look.tap(b, act); LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(0, look.px(44), 1); if (to.getChildCount() > 0) p.leftMargin = look.px(7); to.addView(b, p); }
    private void round(View v, float r) { v.setOutlineProvider(new ViewOutlineProvider() { @Override public void getOutline(View x, Outline o) { o.setRoundRect(0, 0, x.getWidth(), x.getHeight(), look.px(r)); } }); v.setClipToOutline(true); }
    float still = -1; // the tests hold Jarvis still, and give their own videos
    void filled(List<Videos.One> given, Map<String, Bitmap> with) { turn++; list = given; pictures.evictAll(); for (Map.Entry<String, Bitmap> e : with.entrySet()) pictures.put(e.getKey(), e.getValue()); draw(); }
}
