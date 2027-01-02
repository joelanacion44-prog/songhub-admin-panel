package app.eksena.studio;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.view.inputmethod.InputMethodManager;
import android.webkit.CookieManager;
import android.webkit.GeolocationPermissions;
import android.webkit.JsPromptResult;
import android.webkit.JsResult;
import android.webkit.MimeTypeMap;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;
import androidx.browser.customtabs.CustomTabsIntent;
import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** The only screen of the app: the pages of Eksena out of the app itself, and everything they ask of the phone. */
public final class MainActivity extends Activity {
    private interface Answer { void then(boolean yes); }
    private static final int PICK = 1, GALLERY = 2;
    private FrameLayout root;
    private StageView web;
    private Shell shell;
    private Player player;
    private ChatPage chat;
    private VoicePage voicePage;
    private CamPage cam;
    private final List<FrameLayout> rooms = new ArrayList<>(); // the newest is on top
    private Picker picker;
    private String pickTo = "", pickAim = "";
    private Lists lists;
    private final Map<String, java.io.File> voices = new java.util.concurrent.ConcurrentHashMap<>();
    private int voiceCount = 0;
    private Chats chats;
    private Net net;
    private final Net.Ear netEar = this::netNow;
    private JSONObject hand = null; // a script on its way to the Nodes or the camera
    static final String CHAT = "app.eksena.studio.CHAT";
    private Words words;
    private String page = ""; // what is open in the pages: nodes.html#utos
    private String doing = "";
    private String wish = "";
    private boolean seen = false;
    private Site site;
    private Files files; private Films films; private final List<Uri> picked = java.util.Collections.synchronizedList(new ArrayList<>()); // what the person chose for the pages: a film reads it where it is
    private final ExecutorService work = Work.of(1);
    private final Map<Integer, Answer> asked = new HashMap<>();
    private int askCount = 10;
    private ValueCallback<Uri[]> picking;
    private View film;
    private WebChromeClient.CustomViewCallback filmEnd;
    private volatile List<Uri> given = new ArrayList<>();
    private int awake = 0;
    private int falls = 0;
    private long fellAt = -60000;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        root = new FrameLayout(this); root.setBackgroundColor(0xff02060d); setContentView(root); site = new Site(getAssets()); files = new Files(getApplicationContext()); films = new Films(this, files); words = new Words(this); lists = new Lists(this, words); chats = Chats.of(this); net = Net.of(this);
        PackageInfo engine = WebViewCompat.getCurrentWebViewPackage(this);
        if (engine == null || !WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) { oldEngine(); return; }
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG); open(); home("home"); net.hear(netEar); netNow(net.online()); if (state == null) take(getIntent()); if (state == null && Intent.ACTION_MAIN.equals(getIntent().getAction()) && android.animation.ValueAnimator.areAnimatorsEnabled()) { SplashView[] s = { null }; s[0] = new SplashView(this, () -> root.removeView(s[0])); root.addView(s[0], Look.fill()); } // Home is built behind it, so nobody waits for the picture
    }

    /* ---------- the native screens lie over the pages ---------- */

    private final class Hands implements Shell.Host {
        @Override public void page(String path) { for (String[] t : Shell.TOOLS) if (t[1].equals(path) && (Room.ALL.contains(t[0]) || Place.ALL.contains(t[0]))) { room(t[0]); return; } go(path); }
        @Override public void wish(String text) { free(() -> { wish = text; load("nodes.html#utos"); }); }
        @Override public void back() { hideShell(); }
        @Override public void play(Videos.One v) { player = new Player(MainActivity.this, words, v, MainActivity.this::closePlayer, () -> share(v)); root.addView(player, Look.fill()); }
        @Override public void share(Videos.One v) { send(v.uri); }
        @Override public void find() { MainActivity.this.find(); }
        @Override public void talk() { MainActivity.this.talk(); }
        @Override public void shareAll(List<Videos.One> l) { if (l.size() == 1) { send(l.get(0).uri); return; } ArrayList<Uri> u = new ArrayList<>(); for (Videos.One v : l) u.add(v.uri); Intent i = new Intent(Intent.ACTION_SEND_MULTIPLE).setType("video/*").putParcelableArrayListExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION); ClipData clip = ClipData.newUri(getContentResolver(), "Eksena", u.get(0)); for (int n = 1; n < u.size(); n++) clip.addItem(new ClipData.Item(u.get(n))); i.setClipData(clip); startActivity(Intent.createChooser(i, null)); }
        @Override public void removeAll(List<Videos.One> l, Runnable then) { new AlertDialog.Builder(MainActivity.this).setMessage(words.say("Burahin ang " + l.size() + " video sa phone? Hindi na maibabalik ang mga ito.", "Delete " + l.size() + " videos from the phone? They cannot be brought back.")).setPositiveButton(words.say("Burahin", "Delete"), (d, w) -> { int left = 0; for (Videos.One v : l) if (!new Videos(MainActivity.this).remove(v)) left++; if (left > 0) Toast.makeText(MainActivity.this, left + words.say(" ang hindi nabura. Burahin ang mga ito sa Gallery.", " were not deleted. Delete them in the Gallery."), Toast.LENGTH_LONG).show(); then.run(); }).setNegativeButton(words.say("Huwag", "Cancel"), null).show(); }
        @Override public void rename(Videos.One v, Runnable then) { EditText f = new EditText(MainActivity.this); f.setText(Videos.bare(v.name)); f.setSingleLine(true); f.setSelectAllOnFocus(true); f.setFilters(new android.text.InputFilter[] { new android.text.InputFilter.LengthFilter(80) }); FrameLayout in = new FrameLayout(MainActivity.this); int m = new Look(MainActivity.this).px(20); in.setPadding(m, m / 2, m, 0); in.addView(f); new AlertDialog.Builder(MainActivity.this).setTitle(words.say("Pangalan ng video", "Name of the video")).setView(in).setPositiveButton(words.say("I-save", "Save"), (d, w) -> { if (!new Videos(MainActivity.this).rename(v, f.getText().toString())) Toast.makeText(MainActivity.this, words.say("Hindi napalitan ang pangalan. Baka may kapareho na.", "The name was not changed. Another video may have it."), Toast.LENGTH_LONG).show(); then.run(); }).setNegativeButton(words.say("Huwag", "Cancel"), null).show(); f.requestFocus(); }
        @Override public void edit(Videos.One v) { free(() -> { given = new ArrayList<>(Collections.singletonList(v.uri)); load("office.html"); }); }
        @Override public void remove(Videos.One v, Runnable then) { new AlertDialog.Builder(MainActivity.this).setMessage(words.say("Burahin ang video na ito sa phone? Hindi na ito maibabalik.\n\n", "Delete this video from the phone? It cannot be brought back.\n\n") + v.name).setPositiveButton(words.say("Burahin", "Delete"), (d, w) -> { if (!new Videos(MainActivity.this).remove(v)) Toast.makeText(MainActivity.this, words.say("Hindi nabura. Burahin ito sa Gallery.", "It was not deleted. Delete it in the Gallery."), Toast.LENGTH_LONG).show(); then.run(); }).setNegativeButton(words.say("Huwag", "Cancel"), null).show(); }
    }
    private void send(Uri uri) { Intent i = new Intent(Intent.ACTION_SEND).setType("video/*").putExtra(Intent.EXTRA_STREAM, uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION); i.setClipData(ClipData.newUri(getContentResolver(), "Eksena", uri)); startActivity(Intent.createChooser(i, null)); }
    private void closePlayer() { if (player == null) return; player.end(); root.removeView(player); player = null; }
    private void home(String tab) { hideKeys(); opened(); closePicker(); closeFind(); while (!rooms.isEmpty()) closeRoom(); if (shell == null) { shell = new Shell(this, words, new Hands()); root.addView(shell, Look.fill()); } shell.setVisibility(View.VISIBLE); shell.bringToFront(); shell.state(page, awake > 0, doing); shell.show(tab); if (web != null && awake == 0) web.setVisibility(View.INVISIBLE); }
    private void hideShell() { closeVoice(); closeChat(); closePicker(); closeFind(); while (!rooms.isEmpty()) closeRoom(); hideKeys(); if (web == null) return; web.setVisibility(View.VISIBLE); shell.setVisibility(View.GONE); web.requestFocus(); }
    private boolean atHome() { return shell != null && shell.getVisibility() == View.VISIBLE; }
    private void hideKeys() { View f = getCurrentFocus(); if (f != null) { getSystemService(InputMethodManager.class).hideSoftInputFromWindow(f.getWindowToken(), 0); f.clearFocus(); } }
    // The same page as the one that is open is only shown again; another one is opened after asking when a video is being made.
    private void go(String path) { if (path.equals("native:voice")) { voice(""); return; } if (path.equals("chat.html")) { chat(null); return; } if (path.equals("record.html")) { camera(""); return; } if (path.split("#")[0].equals(page.split("#")[0]) && !page.isEmpty() && !path.contains("#")) { hideShell(); return; } free(() -> load(path)); }
    private void free(Runnable then) { if (awake == 0) { then.run(); return; } new AlertDialog.Builder(this).setMessage(words.say("May ginagawa pang video. Titigil iyon kapag nagbukas ka ng iba.", "A video is still being made. It stops when you open something else.")).setPositiveButton(words.say("Hintayin", "Wait for it"), (d, w) -> hideShell()).setNegativeButton(words.say("Itigil at buksan", "Stop and open"), (d, w) -> { rest(); then.run(); }).show(); }
    private void load(String path) { boolean same = path.contains("#") && path.split("#")[0].equals(page.split("#")[0]); page = path; /* Instructions are always read anew: an open page does not know what was changed here since */ boolean fresh = path.startsWith("teach.html"); if (fresh) { same = false; int cut = path.indexOf('#'); web.loadUrl(Site.ORIGIN + "/teach.html?t=" + System.currentTimeMillis() + (cut < 0 ? "" : path.substring(cut))); } else web.loadUrl(Site.ORIGIN + "/" + path); hideShell(); if (!same) opening(); }
    // While a page is read from the app there is Jarvis and its name, and not an empty screen.
    private LinearLayout loader;
    private void opening() { opened(); Look look = new Look(this); LinearLayout l = look.row(LinearLayout.VERTICAL); l.setGravity(Gravity.CENTER); l.setBackgroundColor(Look.NIGHT); l.setClickable(true); JarvisView j = new JarvisView(this); j.busy(true); l.addView(j, Look.line(ViewGroup.LayoutParams.MATCH_PARENT, look.px(200))); TextView t = look.text(words.say("Binubuksan ang ", "Opening ") + (page.equals("app-hand.html") ? hand != null && hand.optString("script").startsWith("/") ? hand.optString("script").startsWith("/live") ? "Live editor" : hand.optString("script").startsWith("/photo") ? "Photo" : "Editor" : "Nodes" : Shell.nameOf(page, words.english())) + "…", 19, Look.WHITE, look.bold); t.setGravity(Gravity.CENTER); t.setPadding(0, look.px(16), 0, 0); l.addView(t); loader = l; root.addView(l, Look.fill()); }
    private void opened() { if (loader != null) { root.removeView(loader); loader = null; } }
    // Nothing is being made any more.
    private void rest() { awake = 0; doing = ""; getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); if (web != null) web.keep(false); WorkService.stop(this); if (shell != null) shell.state(page, false, ""); }
    private void awake(boolean on) {
        int was = awake; awake = Math.max(0, awake + (on ? 1 : -1)); if (was == 0 && awake > 0) { getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); web.keep(true); doing = ""; WorkService.start(this, words.say("Gumagawa ng video…", "Making a video…")); if (Build.VERSION.SDK_INT >= 33 && !askedNotes) { askedNotes = true; need(new String[] { "android.permission.POST_NOTIFICATIONS" }, (yes) -> { if (yes && awake > 0) WorkService.start(this, words.say("Gumagawa ng video…", "Making a video…")); }); } }
        if (was > 0 && awake == 0) { rest(); if (!seen) WorkService.ended(this, words.say("Tapos na. Buksan ang Eksena para makita.", "It is done. Open Eksena to see it.")); } if (shell != null) shell.state(page, awake > 0, doing); if (atHome() && awake > 0) web.setVisibility(View.VISIBLE);
    }
    private boolean askedNotes = false;

    /* ---------- the AI chat, and with or without internet ---------- */

    private void netNow(boolean online) { if (web != null) web.setNetworkAvailable(online); if (shell != null) shell.net(online); if (chat != null) chat.net(online); if (online) chats.flush(null); }
    private void chat(String id) { hideKeys(); home("home"); if (chat == null) { chat = new ChatPage(this, words, chats, net.online(), new Talk()); root.addView(chat, Look.fill()); } chat.bringToFront(); if (id != null) chat.open(id); if (chats.waiting() > 0 && net.online()) chats.flush(null); }
    private void closeChat() { if (chat == null) return; hideKeys(); chat.end(); root.removeView(chat); chat = null; }
    private final class Talk implements ChatPage.Host {
        @Override public void close() { closeChat(); }
        @Override public void copy(String text) { ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Eksena", text)); if (Build.VERSION.SDK_INT < 33) Toast.makeText(MainActivity.this, words.say("Nakopya na", "Copied"), Toast.LENGTH_SHORT).show(); }
        @Override public void share(String text) { startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null)); }
        @Override public void video(String title, String script) { free(() -> give("video", title, script)); }
        @Override public void camera(String script) { closeChat(); MainActivity.this.camera(script); }
        @Override public void voice(String script) { MainActivity.this.voice(script); }
        @Override public void signIn() { closeChat(); go("profile.html"); }
        @Override public void web() { closeChat(); free(() -> load("chat.html")); }
    }
    /* ---------- the own screens of the tools ---------- */

    private void room(String id) { hideKeys(); String[] p = id.startsWith("nodes:") ? id.split(":") : new String[] { id }; FrameLayout r; if (Place.ALL.contains(id)) r = new Place(this, words, lists, id, new Keeper()); else { Room o = new Room(this, words, lists, p[0], new Door()); if (p.length > 1) o.kind(p[1]); r = o; } rooms.add(r); root.addView(r, Look.fill()); shell.setVisibility(View.INVISIBLE); if (rooms.size() > 1) rooms.get(rooms.size() - 2).setVisibility(View.INVISIBLE); }
    private void closeRoom() { if (rooms.isEmpty()) return; root.removeView(rooms.remove(rooms.size() - 1)); if (!rooms.isEmpty()) rooms.get(rooms.size() - 1).setVisibility(View.VISIBLE); else if (shell != null && page != null) shell.setVisibility(View.VISIBLE); }
    private final class Keeper implements Place.Host {
        @Override public void close() { closeRoom(); }
        @Override public void open(String path) { MainActivity.this.go(path); }
        @Override public void room(String id) { MainActivity.this.room(id); }
        @Override public void remind(Runnable then) { MainActivity.this.remind(then); }
        @Override public void mine() { if (!page.isEmpty()) web.evaluateJavascript(Mine.script(MainActivity.this), null); }
        @Override public void tongue(boolean english) { if (!words.set(english)) return; Mine.put(MainActivity.this, "_lang", english ? "en" : "tl"); mine(); while (!rooms.isEmpty()) closeRoom(); shell.draw(); MainActivity.this.room("settings"); }
        @Override public void voices() { voice(""); }
        @Override public void talk() { MainActivity.this.talk(); }
        @Override public void ask(String[] n, Runnable then) { need(n, (yes) -> { if (!yes && !shouldShowRequestPermissionRationale(n[0])) phone("app"); then.run(); }); }
        @Override public void phone(String what) { Uri me = Uri.parse("package:" + getPackageName()); String S = "android.settings."; Intent[] l = what.equals("voice") ? new Intent[] { new Intent(android.speech.tts.TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA), new Intent("com.android.settings.TTS_SETTINGS") } : what.equals("notes") ? new Intent[] { new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, getPackageName()) } : what.equals("battery") ? new Intent[] { new Intent(android.provider.Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS) } : new Intent[0]; for (Intent i : l) try { startActivity(i); return; } catch (RuntimeException e) { /* the next one */ } try { startActivity(new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, me)); } catch (RuntimeException e) { Toast.makeText(MainActivity.this, words.say("Buksan ang Settings ng phone", "Open the settings of the phone"), Toast.LENGTH_LONG).show(); } }
        @Override public void lock(boolean on, Runnable then) { if (on && !getSystemService(android.app.KeyguardManager.class).isDeviceSecure()) { new AlertDialog.Builder(MainActivity.this).setMessage(words.say("Wala pang screen lock ang phone mo. Maglagay muna ng PIN, pattern o fingerprint sa Settings ng phone.", "Your phone has no screen lock yet. First set a PIN, pattern or fingerprint in the settings of the phone.")).setPositiveButton(words.say("Buksan ang Settings", "Open the settings"), (d, n) -> { try { startActivity(new Intent(android.provider.Settings.ACTION_SECURITY_SETTINGS)); } catch (RuntimeException e) { /* there is none */ } }).setNegativeButton(words.say("Mamaya na", "Later"), null).show(); return; } prove((yes) -> { if (!yes) return; kept().edit().putBoolean("lock", on).apply(); then.run(); }); }
        @Override public void hide(boolean on) { secret(); }
        @Override public void signOut(Runnable then) { work.execute(() -> { try { Server.way.ask("/api/box", Status.body("action", "ownerOut")); } catch (Exception e) { /* the cookies go anyway */ } runOnUiThread(() -> { CookieManager.getInstance().removeAllCookies((ok) -> { CookieManager.getInstance().flush(); then.run(); }); if (!page.isEmpty()) web.evaluateJavascript("sessionStorage.clear();localStorage.removeItem('editor-owner')", null); }); }); }
        @Override public void clean(Runnable then) { work.execute(() -> { java.io.File[] l = getCacheDir().listFiles(); if (l != null) for (java.io.File f : l) if (f.isFile() && awake == 0) f.delete(); runOnUiThread(() -> { web.clearCache(true); then.run(); Toast.makeText(MainActivity.this, words.say("Nalinis na", "Cleared"), Toast.LENGTH_SHORT).show(); }); }); }
        @Override public int videos() { return shell == null ? 0 : shell.many(); }
        @Override public void copy(String text) { ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Eksena", text)); }
    }
    private android.content.SharedPreferences kept() { return getSharedPreferences("eksena", MODE_PRIVATE); }

    /* ---------- a spoken talk with Jarvis ---------- */

    private TalkPage talker;
    private void talk() { hideKeys(); closeTalk(); talker = new TalkPage(this, words, Voice.of(this), new Mic(this), new Speaker()); root.addView(talker, Look.fill()); if (shell != null) shell.setVisibility(View.INVISIBLE); if (new Mic(this).there() && checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) talker.press(); }
    private void closeTalk() { if (talker == null) return; hideKeys(); talker.end(); root.removeView(talker); talker = null; if (shell != null && rooms.isEmpty() && web.getVisibility() != View.VISIBLE) shell.setVisibility(View.VISIBLE); }
    private final class Speaker implements TalkPage.Host {
        @Override public void close() { closeTalk(); }
        @Override public void may(Runnable yes, Runnable no) { need(new String[] { Manifest.permission.RECORD_AUDIO }, (ok) -> { if (talker == null) return; if (ok) yes.run(); else no.run(); }); }
        @Override public void act(String what, String text) { closeTalk(); if (shell == null) return; if (what.equals("make")) { new Hands().wish(text); return; } if (what.equals("videos")) { home("videos"); return; } home("home"); new Hands().page(Shell.toolOf(what)[1]); }
        @Override public void password(Runnable then) { EditText f = new EditText(MainActivity.this); f.setInputType(android.text.InputType.TYPE_CLASS_TEXT | android.text.InputType.TYPE_TEXT_VARIATION_PASSWORD); FrameLayout in = new FrameLayout(MainActivity.this); int q = new Look(MainActivity.this).px(20); in.setPadding(q, q / 2, q, 0); in.addView(f); new AlertDialog.Builder(MainActivity.this).setTitle(words.say("Password ng editor", "Password of the editor")).setView(in).setPositiveButton(words.say("Buksan", "Open"), (d, n) -> { String p = f.getText().toString(); if (p.isEmpty()) return; chats.unlock(p, (wrong) -> { if (talker == null) return; if (wrong == null) then.run(); else Toast.makeText(MainActivity.this, wrong, Toast.LENGTH_LONG).show(); }); }).setNeutralButton(words.say("Mag-sign in", "Sign in"), (d, n) -> { closeTalk(); room("profile"); }).setNegativeButton(words.say("Huwag", "Cancel"), null).show(); }
        @Override public void voices() { voice(""); }
        @Override public String here() { return "Now: " + new java.text.SimpleDateFormat("EEEE d MMMM yyyy, HH:mm", Locale.US).format(new java.util.Date()) + ". Screen: Home of the app. " + (awake > 0 ? "A video is being made now" + (doing.isEmpty() ? "" : " (" + doing + ")") + ". " : "No video is being made now. ") + "Videos on the phone: " + (shell == null ? 0 : shell.many()) + ". Projects: " + lists.projects().size() + "."; }
        @Override public boolean online() { return net.online(); }
    }

    /* ---------- the lock of the app: the screen lock of the phone ---------- */

    private static final int PROVE = 3; private Answer proof = null; private View shut = null; private long left = 0; private boolean proving = false;
    private void secret() { if (kept().getBoolean("hide", false)) getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE); }
    @SuppressWarnings("deprecation") private void prove(Answer then) { Intent i = getSystemService(android.app.KeyguardManager.class).createConfirmDeviceCredentialIntent("Eksena", words.say("Patunayan na ikaw ang may-ari ng phone", "Prove that this phone is yours")); if (i == null) { then.then(true); return; } proof = then; proving = true; startActivityForResult(i, PROVE); }
    /** Closes the app behind a cover until the phone says that it is its owner. When the phone has no screen lock any more, there is nothing to ask. */
    private void guard() {
        if (!kept().getBoolean("lock", false) || proving || shut != null || !getSystemService(android.app.KeyguardManager.class).isDeviceSecure()) return; if (left != 0 && android.os.SystemClock.elapsedRealtime() - left < 45000) return; if (talker != null) talker.rest();
        Look look = new Look(this); LinearLayout l = look.row(LinearLayout.VERTICAL); l.setGravity(Gravity.CENTER); l.setBackgroundColor(Look.NIGHT); l.setClickable(true); l.setElevation(look.px(40)); l.addView(look.icon("lock", Look.BLUE, 52), Look.line(look.px(90), look.px(90))); TextView t = look.text(words.say("Nakakandado ang Eksena", "Eksena is locked"), 23, Look.WHITE, look.bold); t.setGravity(Gravity.CENTER); l.addView(t, look.full(8)); TextView b = look.button(words.say("Buksan", "Open"), true, this::unlock); LinearLayout.LayoutParams p = Look.line(look.px(180), look.px(52)); p.topMargin = look.px(20); l.addView(b, p); shut = l; root.addView(l, Look.fill()); unlock();
    }
    private void unlock() { prove((yes) -> { if (yes && shut != null) { root.removeView(shut); shut = null; left = android.os.SystemClock.elapsedRealtime(); } }); }
    private void closePicker() { if (picker != null) { root.removeView(picker); picker = null; } }
    /* ---------- finding, and the reminder ---------- */

    private FindPage finder;
    private void find() { hideKeys(); closeFind(); work.execute(() -> { List<Videos.One> v = new Videos(getApplicationContext()).all(); runOnUiThread(() -> { if (finder != null || web == null || isDestroyed()) return; finder = new FindPage(this, words, lists, v, new Seeker()); root.addView(finder, Look.fill()); if (shell != null) shell.setVisibility(View.INVISIBLE); finder.field().requestFocus(); finder.field().postDelayed(() -> { if (finder != null) getSystemService(InputMethodManager.class).showSoftInput(finder.field(), 0); }, 150); }); }); }
    private void closeFind() { if (finder == null) return; hideKeys(); root.removeView(finder); finder = null; if (shell != null && rooms.isEmpty()) shell.setVisibility(View.VISIBLE); }
    private final class Seeker extends Door implements FindPage.Host {
        private final Hands hands = new Hands();
        @Override public void close() { closeFind(); }
        @Override public void open(String path) { closeFind(); super.open(path); }
        @Override public void room(String id) { closeFind(); super.room(id); }
        @Override public void pick(boolean picture, String to, String aim) { hideKeys(); super.pick(picture, to, aim); }
        @Override public void project(JSONObject p) { hideKeys(); super.project(p); }
        @Override public void page(String path) { closeFind(); hands.page(path); }
        @Override public void play(Videos.One v) { hideKeys(); hands.play(v); }
        @Override public void wish(String text) { closeFind(); hands.wish(text); }
    }
    private void remind(Runnable then) {
        Runnable choose = () -> { int was = Remind.at(this); new android.app.TimePickerDialog(this, (v, h, m) -> { Remind.set(this, h * 60 + m); then.run(); Toast.makeText(this, words.say("Paaalalahanan ka araw-araw nang ", "You will be reminded every day at ") + Remind.clock(h * 60 + m), Toast.LENGTH_LONG).show(); }, was < 0 ? 18 : was / 60, was < 0 ? 0 : was % 60, false).show(); };
        Runnable may = () -> { if (Build.VERSION.SDK_INT < 33) choose.run(); else need(new String[] { "android.permission.POST_NOTIFICATIONS" }, (yes) -> { if (yes) choose.run(); else Toast.makeText(this, words.say("Payagan muna ang notification ng Eksena sa Settings ng phone.", "First allow notifications of Eksena in the settings of the phone."), Toast.LENGTH_LONG).show(); }); };
        if (Remind.at(this) < 0) { may.run(); return; } new AlertDialog.Builder(this).setItems(new String[] { words.say("Palitan ang oras", "Change the time"), words.say("Patayin ang paalala", "Switch the reminder off") }, (d, n) -> { if (n == 0) may.run(); else { Remind.set(this, -1); then.run(); } }).show();
    }
    private class Door implements Room.Host {
        @Override public void remind(Runnable then) { MainActivity.this.remind(then); }
        @Override public void close() { closeRoom(); }
        @Override public void open(String path) { go(path); }
        @Override public boolean isOpen(String path) { return !page.isEmpty() && path.split("#")[0].equals(page.split("#")[0]); }
        @Override public void room(String id) { MainActivity.this.room(id); }
        @Override public void record() { camera(""); }
        @Override public void pick(boolean picture, String to, String aim) { pickTo = to; pickAim = aim; if (picture) { gallery("image/*"); return; } closePicker(); picker = new Picker(MainActivity.this, words, new Picker.Host() {
            @Override public void take(Uri uri) { taken(new ArrayList<>(Collections.singletonList(uri))); } @Override public void gallery() { MainActivity.this.gallery("video/*"); } @Override public void record() { closePicker(); camera(""); } @Override public void close() { closePicker(); } }); root.addView(picker, Look.fill()); }
        @Override public void project(JSONObject p) { String[] where = { words.say("Ituloy sa Editor", "Go on in the Editor"), words.say("Ituloy sa Live editor", "Go on in the Live editor") }; new AlertDialog.Builder(MainActivity.this).setTitle(p.optString("name")).setItems(where, (d, n) -> free(() -> { try { hand = new JSONObject().put("what", "project").put("id", p.optString("id")).put("script", n == 0 ? "/index.html#huling" : "/live.html#huling"); } catch (JSONException e) { return; } load("app-hand.html"); })).show(); }
    }
    private void gallery(String type) { Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type); i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true); try { startActivityForResult(i, GALLERY); } catch (ActivityNotFoundException e) { Toast.makeText(this, words.say("Walang Gallery na makakapagbukas nito.", "No Gallery can open this."), Toast.LENGTH_LONG).show(); } }
    // What was chosen goes to the page over app-hand.html, with what should happen to it first.
    private void taken(List<Uri> list) { closePicker(); free(() -> { given = list; try { hand = new JSONObject().put("what", pickTo.startsWith("/photo") ? "photo" : "takes").put("script", pickTo).put("aim", pickAim); } catch (JSONException e) { return; } load("app-hand.html"); }); }

    /* ---------- the camera ---------- */

    private void camera(String script) { hideKeys(); if (cam != null) { if (!script.isEmpty()) cam.script(script); cam.bringToFront(); return; } cam = new CamPage(this, words, new Lens(this), script, new Film()); root.addView(cam, Look.fill()); behind = atHome(); if (behind) shell.setVisibility(View.INVISIBLE); if (!rooms.isEmpty()) rooms.get(rooms.size() - 1).setVisibility(View.INVISIBLE); } // nothing moves behind the camera: a weak phone needs all it has
    private boolean behind = false;
    private void closeCam() { if (cam == null) return; hideKeys(); cam.end(); root.removeView(cam); cam = null; if (shell != null) { if (behind) shell.setVisibility(View.VISIBLE); shell.refresh(); } behind = false; if (!rooms.isEmpty()) rooms.get(rooms.size() - 1).setVisibility(View.VISIBLE); }
    private final class Film implements CamPage.Host {
        private final Hands hands = new Hands();
        @Override public void close() { closeCam(); }
        @Override public void may(Runnable then, Runnable not) { List<String> n = new ArrayList<>(); n.add(Manifest.permission.CAMERA); n.add(Manifest.permission.RECORD_AUDIO); if (Build.VERSION.SDK_INT < 29) n.add(Manifest.permission.WRITE_EXTERNAL_STORAGE); need(n.toArray(new String[0]), (yes) -> { if (cam == null) return; if (yes) then.run(); else not.run(); }); }
        @Override public void play(Videos.One v) { hands.play(v); }
        @Override public void remove(Videos.One v, Runnable then) { hands.remove(v, then); }
        @Override public void write() { closeCam(); chat(null); }
        @Override public void use(List<Uri> takes, boolean bots) { free(() -> { given = new ArrayList<>(takes); try { hand = new JSONObject().put("what", "takes").put("script", bots ? "/live.html#kuha" : "/index.html#kuha"); } catch (JSONException e) { return; } closeCam(); load("app-hand.html"); }); }
    }
    /* ---------- text to speech ---------- */

    private void voice(String text) { hideKeys(); closeVoice(); voicePage = new VoicePage(this, words, Voice.of(this), text, new Reader()); root.addView(voicePage, Look.fill()); }
    private void closeVoice() { if (voicePage == null) return; hideKeys(); voicePage.end(); root.removeView(voicePage); voicePage = null; }
    private final class Reader implements VoicePage.Host {
        @Override public void close() { closeVoice(); }
        @Override public void video(String text) { free(() -> { closeVoice(); give("video", "", text); }); }
        // The settings of Android where voices are downloaded; each phone has another one of these.
        @Override public void get() { for (Intent i : new Intent[] { new Intent(android.speech.tts.TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA), new Intent("com.android.settings.TTS_SETTINGS"), new Intent(android.provider.Settings.ACTION_SETTINGS) }) try { startActivity(i); return; } catch (RuntimeException e) { /* the next one */ } }
        @Override public void save(String text, boolean share) {
            java.io.File to = new java.io.File(getCacheDir(), "voice-" + (voiceCount += 1) + ".wav"); Voice.of(MainActivity.this).file(text, to, null, -1, 0, (wrong) -> { if (wrong != null) { said(wrong); to.delete(); return; }
                if (!share && Build.VERSION.SDK_INT < 29) need(new String[] { Manifest.permission.WRITE_EXTERNAL_STORAGE }, (yes) -> { if (yes) put(text, to, false); else said(words.say("Walang pahintot sa storage.", "No permission for the storage.")); }); else put(text, to, share); });
        }
        private void said(String t) { if (voicePage != null) voicePage.tell(t); }
        private void put(String text, java.io.File from, boolean share) { work.execute(() -> { String told; try { String name = text.replaceAll("[^\\p{L}\\p{N} ]", "").trim(); String key = files.start((name.length() > 40 ? name.substring(0, 40).trim() : name) + ".wav", "audio/x-wav", share); try (java.io.InputStream in = new java.io.FileInputStream(from)) { byte[] b = new byte[65536]; for (int n; (n = in.read(b)) > 0;) files.part(key, n == b.length ? b : java.util.Arrays.copyOf(b, n)); } if (share) { Uri uri = (Uri) files.shared(key)[0]; runOnUiThread(() -> { Intent i = new Intent(Intent.ACTION_SEND).setType("audio/*").putExtra(Intent.EXTRA_STREAM, uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION); i.setClipData(ClipData.newUri(getContentResolver(), "Eksena", uri)); startActivity(Intent.createChooser(i, null)); }); told = ""; } else told = words.say("Naka-save na sa ", "Saved to ") + files.keep(key); } catch (Exception e) { told = MainActivity.words(e); } from.delete(); String t = told; runOnUiThread(() -> said(t)); }); }
    }
    // The pages ask for the sound of a line; they fetch it from /__voice/.
    private void speak(JSONObject o, int id, JavaScriptReplyProxy reply) { String name = "v" + (voiceCount += 1); java.io.File to = new java.io.File(getCacheDir(), name + ".wav"); Voice.of(this).file(o.optString("text"), to, "en".equals(o.optString("lang")), o.optInt("voice", -1), (float) o.optDouble("pitch", 0), (wrong) -> { if (wrong != null) { to.delete(); answer(reply, id, null, wrong); return; } voices.put(name, to); answer(reply, id, name, null); }); }
    private WebResourceResponse voiceFile(String name) { java.io.File f = voices.remove(name); if (f == null) return Site.none(); try { java.io.InputStream in = new java.io.FileInputStream(f) { @Override public void close() throws java.io.IOException { super.close(); f.delete(); } }; return new WebResourceResponse("audio/wav", null, 200, "OK", Collections.singletonMap("cache-control", "no-store"), in); } catch (java.io.IOException e) { return Site.none(); } }

    // A script goes to the pages over an empty page of the app, where bridge.js puts it where the Nodes and the camera look for it.
    private void give(String what, String title, String script) { try { hand = new JSONObject().put("what", what).put("title", title).put("script", script); } catch (JSONException e) { return; } closeChat(); load("app-hand.html"); }


    private void oldEngine() {
        new AlertDialog.Builder(this).setTitle("I-update muna ang WebView").setMessage("Luma ang Android System WebView ng phone na ito. I-update ito sa Play Store, tapos buksan ulit ang Eksena.").setCancelable(false)
            .setPositiveButton("Buksan ang Play Store", (d, w) -> { outside(Uri.parse("https://play.google.com/store/apps/details?id=com.google.android.webview"), false); finish(); }).setNegativeButton("Isara", (d, w) -> finish()).show();
    }

    private void open() {
        web = new StageView(this); web.setBackgroundColor(0xff02060d); root.addView(web, 0, Look.fill());
        WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW); s.setGeolocationEnabled(true); s.setUseWideViewPort(true); s.setSupportZoom(false); s.setTextZoom(100); s.setUserAgentString(s.getUserAgentString() + " EksenaApp/" + BuildConfig.VERSION_NAME);
        CookieManager.getInstance().setAcceptCookie(true); CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        WebViewCompat.addWebMessageListener(web, "EksenaNative", Collections.singleton(Site.ORIGIN), (view, message, from, main, reply) -> { String data = message.getData(); if (data != null && Site.isOurs(from)) heard(data, reply); });
        web.setWebViewClient(new Pages()); web.setWebChromeClient(new Chrome());
    }

    /* ---------- pages ---------- */

    private final class Pages extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl(); String path = uri.getPath(); if (Site.isOurs(uri) && path != null && path.startsWith("/__given/")) return givenFile(path.substring(9)); if (Site.isOurs(uri) && path != null && path.startsWith("/__film/")) return films.answer(path.substring(8)); if (Site.isOurs(uri) && path != null && path.startsWith("/__voice/")) return voiceFile(path.substring(9)); if (Site.isOurs(uri) && "/app-bridge.js".equals(path)) { WebResourceResponse r = site.answer(uri, request.getMethod()); String first = Mine.script(MainActivity.this); if (r == null || r.getData() == null || first.isEmpty()) return r; try (java.io.InputStream in = r.getData()) { java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream(); o.write(first.getBytes(java.nio.charset.StandardCharsets.UTF_8)); byte[] b = new byte[16384]; for (int n; (n = in.read(b)) > 0;) o.write(b, 0, n); r.setData(new java.io.ByteArrayInputStream(o.toByteArray())); return r; } catch (java.io.IOException e) { return site.answer(uri, request.getMethod()); } } return site.answer(uri, request.getMethod());
        }
        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl(); if (!request.isForMainFrame()) return false;
            if (Site.isOurs(uri) && ("/".equals(uri.getPath()) || "/index.html".equals(uri.getPath())) && uri.getFragment() == null && uri.getQuery() == null && !request.isRedirect()) { home("home"); return true; } // the logo of a page
            if (Site.isOurs(uri) && "/chat.html".equals(uri.getPath()) && !request.isRedirect()) { chat(null); return true; }
            if (Site.isOurs(uri) && "/record.html".equals(uri.getPath()) && !request.isRedirect()) { view.evaluateJavascript("(() => { const t = sessionStorage.getItem('script-to-read') || ''; sessionStorage.removeItem('script-to-read'); return t; })()", (t) -> { String s = ""; try { s = new JSONArray("[" + t + "]").optString(0, ""); } catch (JSONException e) { /* without a script */ } camera(s); }); return true; }
            if (Site.isOurs(uri)) { if (!request.isRedirect()) return false; view.loadUrl(uri.toString()); return true; } // the server sends back to a page: it is taken out of the app, which only happens for a new start
            outside(uri, isSignIn(uri)); return true;
        }
        @Override public void onPageCommitVisible(WebView view, String url) { if (!url.contains("/app-hand.html")) opened(); }
        @Override public void onPageStarted(WebView view, String url, android.graphics.Bitmap icon) { Uri u = Uri.parse(url); if (awake > 0) rest(); if (Site.isOurs(u) && u.getPath() != null) { page = u.getPath().substring(1); if (page.isEmpty()) page = "index.html"; } }
        @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) { if (request.isForMainFrame() && Site.isOurs(request.getUrl())) { Toast.makeText(MainActivity.this, "Walang internet. Subukan ulit mamaya.", Toast.LENGTH_LONG).show(); page = ""; home("home"); } }
        // The part of Android that draws the pages has died, mostly because the memory was full. It is opened again, but not for ever.
        @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            long now = SystemClock.elapsedRealtime(); falls = now - fellAt < 60000 ? falls + 1 : 1; fellAt = now; root.removeView(view); if (film != null) { root.removeView(film); film = null; filmEnd = null; } web = null; picking = null; opened(); rest(); view.destroy(); page = "";
            if (falls < 3) { open(); home("home"); Toast.makeText(MainActivity.this, "Naubusan ng memory. Binuksan ulit ang Eksena.", Toast.LENGTH_LONG).show(); return true; }
            new AlertDialog.Builder(MainActivity.this).setTitle("Hindi mabuksan ang Eksena").setMessage("Paulit-ulit na tumigil ang Android System WebView. Isara ang ibang app, o i-update ang WebView sa Play Store.").setCancelable(false).setPositiveButton("Subukan ulit", (d, w) -> { falls = 0; open(); home("home"); }).setNegativeButton("Isara", (d, w) -> finish()).show(); return true;
        }
    }
    private static boolean isSignIn(Uri uri) { String h = String.valueOf(uri.getHost()); String p = String.valueOf(uri.getPath()); return h.equals("accounts.google.com") || (h.endsWith("facebook.com") && p.contains("/dialog/oauth")); }
    // Signing in happens in a tab of the browser that belongs to the app: Google does not allow it inside an app. All other links open where they belong.
    private void outside(Uri uri, boolean tab) {
        String scheme = String.valueOf(uri.getScheme()); if (!scheme.equals("https") && !scheme.equals("http") && !scheme.equals("mailto") && !scheme.equals("tel")) return;
        try { if (tab) new CustomTabsIntent.Builder().setShowTitle(true).build().launchUrl(this, uri); else startActivity(new Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE)); } catch (ActivityNotFoundException e) { Toast.makeText(this, "Walang app na makakapagbukas nito.", Toast.LENGTH_LONG).show(); }
    }

    private WebResourceResponse givenFile(String number) {
        try { List<Uri> list = given; Uri uri = list.get(Integer.parseInt(number)); String type = getContentResolver().getType(uri); return new WebResourceResponse(type == null ? "application/octet-stream" : type, null, 200, "OK", Collections.singletonMap("cache-control", "no-store"), getContentResolver().openInputStream(uri)); } catch (Exception e) { return Site.none(); }
    }

    /* ---------- what comes in from other apps ---------- */

    @SuppressWarnings("deprecation") private boolean take(Intent intent) {
        if (intent == null || web == null || (intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return false; String action = intent.getAction(); Uri data = intent.getData(); if ("app.eksena.studio.GO".equals(action)) { String to = String.valueOf(intent.getStringExtra("go")); home("home"); switch (to) { case "find": find(); break; case "nodes": room("nodes"); break; case "record": camera(""); break; case "chat": chat(null); break; default: } return true; } if (CHAT.equals(action)) { chat(intent.getStringExtra("chat")); return true; }
        if (Intent.ACTION_VIEW.equals(action) && data != null && Site.isOurs(data) && ("/oauth/youtube".equals(data.getPath()) || "/oauth/facebook".equals(data.getPath()))) { page = "profile.html"; web.loadUrl(data.toString()); hideShell(); return true; }
        List<Uri> list = new ArrayList<>(); if (Intent.ACTION_SEND.equals(action)) { Uri one = intent.getParcelableExtra(Intent.EXTRA_STREAM); if (one != null) list.add(one); } else if (Intent.ACTION_SEND_MULTIPLE.equals(action)) { ArrayList<Uri> many = intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM); if (many != null) list.addAll(many); }
        list.removeIf((u) -> u == null || !"content".equals(u.getScheme()) || (getPackageName() + ".files").equals(u.getAuthority())); if (list.isEmpty()) return false; free(() -> { given = list; load("office.html"); }); return true;
    }
    @Override protected void onNewIntent(Intent intent) { super.onNewIntent(intent); setIntent(intent); take(intent); }

    /* ---------- what the pages ask for; see bridge.js ---------- */

    private void heard(String data, JavaScriptReplyProxy reply) {
        JSONObject o; try { o = new JSONObject(data); } catch (JSONException e) { return; } int id = o.optInt("id"); String op = o.optString("op");
        switch (op) {
            case "open": case "part": case "keep": case "drop":
                if (op.equals("open") && o.optString("use").equals("save") && Build.VERSION.SDK_INT < 29) { need(new String[] { Manifest.permission.WRITE_EXTERNAL_STORAGE }, (yes) -> { if (yes) file(op, o, id, reply); else answer(reply, id, null, "Walang pahintot sa storage"); }); return; } file(op, o, id, reply); return;
            case "same": work.execute(() -> answer(reply, id, films.same(o, picked, given), null)); return;
            case "whole": work.execute(() -> { try { films.take(o.optString("key"), files.whole(o.optString("key"))); answer(reply, id, true, null); } catch (Exception e) { answer(reply, id, null, words(e)); } }); return;
            case "film": films.start(o, (part) -> runOnUiThread(() -> { try { reply.postMessage(new JSONObject().put("id", id).put("part", part).toString()); } catch (Exception e) { /* the page is gone */ } }), (value, error) -> answer(reply, id, value, error)); return;
            case "filmstop": films.stop(); answer(reply, id, true, null); return;
            case "filmdrop": work.execute(() -> { films.drop(o.optJSONArray("keys")); answer(reply, id, true, null); }); return;
            case "share": work.execute(() -> { try { share(o, id, reply); } catch (Exception e) { answer(reply, id, null, words(e)); } }); return;
            case "copy": ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Eksena", o.optString("text"))); answer(reply, id, true, null); return;
            case "awake": awake(o.optBoolean("on")); answer(reply, id, true, null); return;
            case "given": { List<Uri> list = given; JSONArray out = new JSONArray(); try { for (int i = 0; i < list.size(); i++) { String type = getContentResolver().getType(list.get(i)); out.put(new JSONObject().put("at", i).put("name", nameOf(list.get(i), i, type)).put("type", type == null ? "" : type)); } } catch (JSONException e) { /* an empty list */ } answer(reply, id, out, null); return; }
            case "doing": doing = o.optString("text"); if (awake > 0) { if (!doing.isEmpty() && WorkService.runs()) WorkService.tell(this, doing); if (shell != null) shell.state(page, true, doing); } answer(reply, id, true, null); return;
            case "mine": Mine.told(this, o.optJSONObject("values"), o.optLong("at")); answer(reply, id, true, null); return;
            case "lang": Mine.tongue(this, o.optBoolean("english")); if (words.set(o.optBoolean("english")) && shell != null) shell.draw(); answer(reply, id, true, null); return;
            case "speak": speak(o, id, reply); return;
            case "hand": { JSONObject h = hand; hand = null; answer(reply, id, h, null); return; }
            case "wrong": home("home"); chat(null); new AlertDialog.Builder(this).setMessage(o.optString("text")).setPositiveButton("OK", null).show(); answer(reply, id, true, null); return;
            case "talks": if (!chats.imported()) chats.take(o.optJSONArray("chats"), o.optJSONArray("stars")); chats.niche(o.optString("niche")); answer(reply, id, chats.device(), null); return;
            case "wish": { String w = wish; wish = ""; answer(reply, id, w, null); return; }
            case "projects": lists.projects(o.optJSONArray("list")); answer(reply, id, true, null); return;
            case "characters": lists.characters(o.optJSONArray("list")); answer(reply, id, true, null); return;
            case "home": home("home"); answer(reply, id, true, null); return;
            case "taken": given = new ArrayList<>(); answer(reply, id, true, null); return;
            default: answer(reply, id, null, "Hindi kilala: " + op);
        }
    }
    private void file(String op, JSONObject o, int id, JavaScriptReplyProxy reply) {
        work.execute(() -> { try { String key = o.optString("key"); Object value = true; if (op.equals("open")) value = files.start(o.optString("name"), o.optString("type"), !o.optString("use").equals("save")); else if (op.equals("part")) files.part(key, Base64.decode(o.getString("data"), Base64.DEFAULT)); else if (op.equals("keep")) value = files.keep(key); else files.drop(key); answer(reply, id, value, null); } catch (Exception e) { answer(reply, id, null, words(e)); } });
    }
    private void share(JSONObject o, int id, JavaScriptReplyProxy reply) throws Exception {
        JSONArray keys = o.optJSONArray("keys"); ArrayList<Uri> list = new ArrayList<>(); String kind = null; for (int i = 0; keys != null && i < keys.length(); i++) { Object[] f = files.shared(keys.getString(i)); list.add((Uri) f[0]); String type = (String) f[1]; kind = kind == null || kind.equals(type) ? type : "*/*"; }
        Intent send = new Intent(list.size() > 1 ? Intent.ACTION_SEND_MULTIPLE : Intent.ACTION_SEND).setType(kind == null ? "text/plain" : kind); String text = o.optString("text"); if (!text.isEmpty()) send.putExtra(Intent.EXTRA_TEXT, text); String title = o.optString("title"); if (!title.isEmpty()) send.putExtra(Intent.EXTRA_SUBJECT, title);
        if (list.size() > 1) send.putParcelableArrayListExtra(Intent.EXTRA_STREAM, list); else if (list.size() == 1) send.putExtra(Intent.EXTRA_STREAM, list.get(0)); if (!list.isEmpty()) { ClipData clip = ClipData.newUri(getContentResolver(), "Eksena", list.get(0)); for (int i = 1; i < list.size(); i++) clip.addItem(new ClipData.Item(list.get(i))); send.setClipData(clip); send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION); }
        runOnUiThread(() -> { startActivity(Intent.createChooser(send, null)); answer(reply, id, true, null); });
    }
    private static String words(Exception e) { return e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage(); }
    private void answer(JavaScriptReplyProxy reply, int id, Object value, String error) { runOnUiThread(() -> { try { reply.postMessage(new JSONObject().put("id", id).put("value", value == null ? JSONObject.NULL : value).put("error", error == null ? JSONObject.NULL : error).toString()); } catch (Exception e) { /* the page has gone */ } }); }
    private String nameOf(Uri uri, int i, String type) {
        try (Cursor c = getContentResolver().query(uri, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) { if (c != null && c.moveToFirst() && c.getString(0) != null) return Files.clean(c.getString(0)); } catch (RuntimeException e) { /* it gets a name of ours */ } String end = MimeTypeMap.getSingleton().getExtensionFromMimeType(type); return "shared-" + (i + 1) + (end == null ? "" : "." + end);
    }

    /* ---------- permissions ---------- */

    private void need(String[] names, Answer then) { List<String> missing = new ArrayList<>(); for (String n : names) if (checkSelfPermission(n) != PackageManager.PERMISSION_GRANTED) missing.add(n); if (missing.isEmpty()) { then.then(true); return; } int code = askCount++; asked.put(code, then); requestPermissions(missing.toArray(new String[0]), code); }
    @Override public void onRequestPermissionsResult(int code, String[] names, int[] results) { super.onRequestPermissionsResult(code, names, results); Answer then = asked.remove(code); if (then == null) return; boolean yes = results.length > 0; boolean place = false; for (int i = 0; i < results.length; i++) { if (results[i] != PackageManager.PERMISSION_GRANTED) yes = false; else if (names[i].equals(Manifest.permission.ACCESS_COARSE_LOCATION)) place = true; } then.then(yes || place); }

    private final class Chrome extends WebChromeClient {
        @Override public void onPermissionRequest(PermissionRequest request) {
            if (!Site.isOurs(request.getOrigin())) { request.deny(); return; } Set<String> names = new LinkedHashSet<>(); List<String> may = new ArrayList<>();
            for (String r : request.getResources()) { if (r.equals(PermissionRequest.RESOURCE_AUDIO_CAPTURE)) { names.add(Manifest.permission.RECORD_AUDIO); may.add(r); } else if (r.equals(PermissionRequest.RESOURCE_VIDEO_CAPTURE)) { names.add(Manifest.permission.CAMERA); may.add(r); } }
            if (may.isEmpty()) { request.deny(); return; } need(names.toArray(new String[0]), (yes) -> { if (yes) request.grant(may.toArray(new String[0])); else request.deny(); });
        }
        @Override public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) { if (!Site.isOurs(Uri.parse(origin))) { callback.invoke(origin, false, false); return; } need(new String[] { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }, (yes) -> callback.invoke(origin, yes, false)); }
        @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (picking != null) picking.onReceiveValue(null); picking = callback; Set<String> types = new LinkedHashSet<>(); for (String group : params.getAcceptTypes()) for (String t : group.split(",")) { t = t.trim().toLowerCase(Locale.ROOT); if (t.isEmpty()) continue; if (t.startsWith(".")) { String m = MimeTypeMap.getSingleton().getMimeTypeFromExtension(t.substring(1)); types.add(m == null ? "*/*" : m); } else types.add(t); } if (types.contains("*/*")) types.clear();
            Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(types.size() == 1 ? types.iterator().next() : "*/*"); if (types.size() > 1) i.putExtra(Intent.EXTRA_MIME_TYPES, types.toArray(new String[0])); i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
            try { startActivityForResult(i, PICK); } catch (ActivityNotFoundException e) { picking = null; callback.onReceiveValue(null); } return true;
        }
        @Override public void onShowCustomView(View view, CustomViewCallback callback) { if (film != null) { callback.onCustomViewHidden(); return; } film = view; filmEnd = callback; root.addView(view, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)); bars(false); }
        @Override public void onHideCustomView() { if (film == null) return; root.removeView(film); film = null; filmEnd = null; bars(true); }
        @Override public boolean onJsAlert(WebView view, String url, String message, JsResult result) { talk(message, null, result, false); return true; }
        @Override public boolean onJsConfirm(WebView view, String url, String message, JsResult result) { talk(message, null, result, true); return true; }
        @Override public boolean onJsPrompt(WebView view, String url, String message, String value, JsPromptResult result) { EditText field = new EditText(MainActivity.this); field.setText(value); talk(message, field, result, true); return true; }
        @Override public boolean onJsBeforeUnload(WebView view, String url, String message, JsResult result) { talk("Umalis sa page na ito? May hindi pa tapos.", null, result, true); return true; }
    }
    private void talk(String message, EditText field, JsResult result, boolean choice) {
        AlertDialog.Builder b = new AlertDialog.Builder(this).setMessage(message).setOnCancelListener((d) -> result.cancel()).setPositiveButton("OK", (d, w) -> { if (field != null) ((JsPromptResult) result).confirm(field.getText().toString()); else result.confirm(); }); if (field != null) b.setView(field); if (choice) b.setNegativeButton("Huwag", (d, w) -> result.cancel()); b.show();
    }
    @SuppressWarnings("deprecation") private void bars(boolean shown) { getWindow().getDecorView().setSystemUiVisibility(shown ? View.SYSTEM_UI_FLAG_VISIBLE : View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY); }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data); if (code == PROVE) { Answer then = proof; proof = null; proving = false; if (then != null) then.then(result == RESULT_OK); return; } if (code != GALLERY && (code != PICK || picking == null)) return; List<Uri> list = new ArrayList<>(); if (result == RESULT_OK && data != null) { if (data.getClipData() != null) for (int i = 0; i < data.getClipData().getItemCount(); i++) list.add(data.getClipData().getItemAt(i).getUri()); else if (data.getData() != null) list.add(data.getData()); }
        list.removeIf((u) -> u == null || !"content".equals(u.getScheme())); if (code == GALLERY) { if (!list.isEmpty()) taken(list); return; } picked.addAll(list); while (picked.size() > 200) picked.remove(0); picking.onReceiveValue(list.isEmpty() ? null : list.toArray(new Uri[0])); picking = null;
    }

    /* ---------- the back key, and the life of the app ---------- */

    private static final String CLOSE = "(() => { const d = [...document.querySelectorAll('dialog[open]')].pop(); if (!d) { if (!document.body.classList.contains('sheet')) return false; document.querySelector('#sheetTop .shut,#liveTop .shut')?.click(); return true; } if (d.dispatchEvent(new Event('cancel', { cancelable: true })) && d.open) d.close(); return true; })()";
    @SuppressWarnings("deprecation") @Override public void onBackPressed() { if (shut != null) { moveTaskToBack(true); return; } if (talker != null && voicePage == null) { closeTalk(); return; } if (player != null) { closePlayer(); return; } if (cam != null) { if (!cam.back()) closeCam(); return; } if (voicePage != null) { closeVoice(); return; } if (picker != null) { closePicker(); return; } if (finder != null) { closeFind(); return; } if (!rooms.isEmpty() && chat == null) { closeRoom(); return; } if (chat != null) { if (!chat.back()) closeChat(); return; } if (film != null && filmEnd != null) { filmEnd.onCustomViewHidden(); return; } if (web == null) { super.onBackPressed(); return; } if (atHome()) { if (shell.back()) return; if (!shell.tab().equals("home")) shell.show("home"); else moveTaskToBack(true); return; } boolean[] told = { false }; if (loader != null) { home("home"); return; } root.postDelayed(() -> { if (!told[0] && !atHome()) { told[0] = true; home("home"); } }, 700); /* a page that hangs does not hold the person */ web.evaluateJavascript(CLOSE, (closed) -> { if (told[0]) return; told[0] = true; if ("true".equals(closed)) return; home("home"); }); }
    @Override public void onConfigurationChanged(Configuration c) { super.onConfigurationChanged(c); }
    @Override protected void onStart() { super.onStart(); seen = true; secret(); if (web != null) guard(); if (!rooms.isEmpty() && rooms.get(rooms.size() - 1) instanceof Place) ((Place) rooms.get(rooms.size() - 1)).draw(); WorkService.seen(this); if (chats != null) chats.open = chat == null ? null : chats.open; if (atHome() && shell != null) shell.refresh(); if (voicePage != null) voicePage.drawVoices(); if (cam != null) cam.seen(true); }
    @Override protected void onStop() { super.onStop(); seen = false; if (shut == null && !proving) left = Math.max(1, android.os.SystemClock.elapsedRealtime()); if (voicePage != null) voicePage.end(); if (cam != null) cam.seen(false); }
    @Override protected void onPause() { super.onPause(); if (talker != null) talker.rest(); CookieManager.getInstance().flush(); } // the page is not paused: a video that is being made goes on as long as Android allows
    @Override protected void onDestroy() { if (talker != null) talker.end(); if (net != null) net.leave(netEar); if (chat != null) chat.end(); if (cam != null) cam.end(); closePlayer(); if (films != null) films.stop(); WorkService.stop(this); if (shell != null) shell.close(); if (web != null) { root.removeAllViews(); web.destroy(); web = null; } work.shutdown(); super.onDestroy(); }
}
