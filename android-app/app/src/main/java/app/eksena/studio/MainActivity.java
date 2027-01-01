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
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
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
import java.util.concurrent.Executors;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** The only screen of the app: the pages of Eksena out of the app itself, and everything they ask of the phone. */
public final class MainActivity extends Activity {
    private interface Answer { void then(boolean yes); }
    private static final int PICK = 1;
    private FrameLayout root;
    private WebView web;
    private Site site;
    private Files files;
    private final ExecutorService work = Executors.newSingleThreadExecutor();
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
        root = new FrameLayout(this); root.setBackgroundColor(0xff02060d); setContentView(root); site = new Site(getAssets()); files = new Files(getApplicationContext());
        PackageInfo engine = WebViewCompat.getCurrentWebViewPackage(this);
        if (engine == null || !WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) { oldEngine(); return; }
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG); open(); if (state != null || !take(getIntent())) web.loadUrl(Site.ORIGIN + "/");
    }

    private void oldEngine() {
        new AlertDialog.Builder(this).setTitle("I-update muna ang WebView").setMessage("Luma ang Android System WebView ng phone na ito. I-update ito sa Play Store, tapos buksan ulit ang Eksena.").setCancelable(false)
            .setPositiveButton("Buksan ang Play Store", (d, w) -> { outside(Uri.parse("https://play.google.com/store/apps/details?id=com.google.android.webview"), false); finish(); }).setNegativeButton("Isara", (d, w) -> finish()).show();
    }

    private void open() {
        web = new WebView(this); web.setBackgroundColor(0xff02060d); root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW); s.setGeolocationEnabled(true); s.setUseWideViewPort(true); s.setSupportZoom(false); s.setTextZoom(100); s.setUserAgentString(s.getUserAgentString() + " EksenaApp/" + BuildConfig.VERSION_NAME);
        CookieManager.getInstance().setAcceptCookie(true); CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        WebViewCompat.addWebMessageListener(web, "EksenaNative", Collections.singleton(Site.ORIGIN), (view, message, from, main, reply) -> { String data = message.getData(); if (data != null && Site.isOurs(from)) heard(data, reply); });
        web.setWebViewClient(new Pages()); web.setWebChromeClient(new Chrome());
    }

    /* ---------- pages ---------- */

    private final class Pages extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl(); String path = uri.getPath(); if (Site.isOurs(uri) && path != null && path.startsWith("/__given/")) return givenFile(path.substring(9)); return site.answer(uri, request.getMethod());
        }
        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl(); if (!request.isForMainFrame()) return false;
            if (Site.isOurs(uri)) { if (!request.isRedirect()) return false; view.loadUrl(uri.toString()); return true; } // the server sends back to a page: it is taken out of the app, which only happens for a new start
            outside(uri, isSignIn(uri)); return true;
        }
        @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) { if (request.isForMainFrame() && Site.isOurs(request.getUrl())) { Toast.makeText(MainActivity.this, "Walang internet. Subukan ulit mamaya.", Toast.LENGTH_LONG).show(); view.loadUrl(Site.ORIGIN + "/"); } }
        // The part of Android that draws the pages has died, mostly because the memory was full. It is opened again, but not for ever.
        @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            long now = SystemClock.elapsedRealtime(); falls = now - fellAt < 60000 ? falls + 1 : 1; fellAt = now; root.removeAllViews(); view.destroy(); web = null; film = null; picking = null; awake = 0; getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            if (falls < 3) { open(); web.loadUrl(Site.ORIGIN + "/"); Toast.makeText(MainActivity.this, "Naubusan ng memory. Binuksan ulit ang Eksena.", Toast.LENGTH_LONG).show(); return true; }
            new AlertDialog.Builder(MainActivity.this).setTitle("Hindi mabuksan ang Eksena").setMessage("Paulit-ulit na tumigil ang Android System WebView. Isara ang ibang app, o i-update ang WebView sa Play Store.").setCancelable(false).setPositiveButton("Subukan ulit", (d, w) -> { falls = 0; open(); web.loadUrl(Site.ORIGIN + "/"); }).setNegativeButton("Isara", (d, w) -> finish()).show(); return true;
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
        if (intent == null || web == null || (intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return false; String action = intent.getAction(); Uri data = intent.getData();
        if (Intent.ACTION_VIEW.equals(action) && data != null && Site.isOurs(data) && ("/oauth/youtube".equals(data.getPath()) || "/oauth/facebook".equals(data.getPath()))) { web.loadUrl(data.toString()); return true; }
        List<Uri> list = new ArrayList<>(); if (Intent.ACTION_SEND.equals(action)) { Uri one = intent.getParcelableExtra(Intent.EXTRA_STREAM); if (one != null) list.add(one); } else if (Intent.ACTION_SEND_MULTIPLE.equals(action)) { ArrayList<Uri> many = intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM); if (many != null) list.addAll(many); }
        list.removeIf((u) -> u == null || !"content".equals(u.getScheme()) || (getPackageName() + ".files").equals(u.getAuthority())); if (list.isEmpty()) return false; given = list; web.loadUrl(Site.ORIGIN + "/office.html"); return true;
    }
    @Override protected void onNewIntent(Intent intent) { super.onNewIntent(intent); setIntent(intent); take(intent); }

    /* ---------- what the pages ask for; see bridge.js ---------- */

    private void heard(String data, JavaScriptReplyProxy reply) {
        JSONObject o; try { o = new JSONObject(data); } catch (JSONException e) { return; } int id = o.optInt("id"); String op = o.optString("op");
        switch (op) {
            case "open": case "part": case "keep": case "drop":
                if (op.equals("open") && o.optString("use").equals("save") && Build.VERSION.SDK_INT < 29) { need(new String[] { Manifest.permission.WRITE_EXTERNAL_STORAGE }, (yes) -> { if (yes) file(op, o, id, reply); else answer(reply, id, null, "Walang pahintot sa storage"); }); return; } file(op, o, id, reply); return;
            case "share": work.execute(() -> { try { share(o, id, reply); } catch (Exception e) { answer(reply, id, null, words(e)); } }); return;
            case "copy": ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Eksena", o.optString("text"))); answer(reply, id, true, null); return;
            case "awake": awake = Math.max(0, awake + (o.optBoolean("on") ? 1 : -1)); if (awake > 0) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); answer(reply, id, true, null); return;
            case "given": { List<Uri> list = given; JSONArray out = new JSONArray(); try { for (int i = 0; i < list.size(); i++) { String type = getContentResolver().getType(list.get(i)); out.put(new JSONObject().put("at", i).put("name", nameOf(list.get(i), i, type)).put("type", type == null ? "" : type)); } } catch (JSONException e) { /* an empty list */ } answer(reply, id, out, null); return; }
            case "taken": given = new ArrayList<>(); answer(reply, id, true, null); return;
            default: answer(reply, id, null, "Hindi kilala: " + op);
        }
    }
    private void file(String op, JSONObject o, int id, JavaScriptReplyProxy reply) {
        work.execute(() -> { try { String key = o.optString("key"); Object value = true; if (op.equals("open")) value = files.start(o.optString("name"), o.optString("type"), o.optString("use").equals("share")); else if (op.equals("part")) files.part(key, Base64.decode(o.getString("data"), Base64.DEFAULT)); else if (op.equals("keep")) value = files.keep(key); else files.drop(key); answer(reply, id, value, null); } catch (Exception e) { answer(reply, id, null, words(e)); } });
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
        super.onActivityResult(code, result, data); if (code != PICK || picking == null) return; List<Uri> list = new ArrayList<>(); if (result == RESULT_OK && data != null) { if (data.getClipData() != null) for (int i = 0; i < data.getClipData().getItemCount(); i++) list.add(data.getClipData().getItemAt(i).getUri()); else if (data.getData() != null) list.add(data.getData()); }
        list.removeIf((u) -> u == null || !"content".equals(u.getScheme())); picking.onReceiveValue(list.isEmpty() ? null : list.toArray(new Uri[0])); picking = null;
    }

    /* ---------- the back key, and the life of the app ---------- */

    private static final String CLOSE = "(() => { const d = [...document.querySelectorAll('dialog[open]')].pop(); if (!d) return false; if (d.dispatchEvent(new Event('cancel', { cancelable: true })) && d.open) d.close(); return true; })()";
    @SuppressWarnings("deprecation") @Override public void onBackPressed() { if (film != null && filmEnd != null) { filmEnd.onCustomViewHidden(); return; } if (web == null) { super.onBackPressed(); return; } web.evaluateJavascript(CLOSE, (closed) -> { if ("true".equals(closed)) return; if (web.canGoBack()) web.goBack(); else moveTaskToBack(true); }); }
    @Override public void onConfigurationChanged(Configuration c) { super.onConfigurationChanged(c); }
    @Override protected void onPause() { super.onPause(); CookieManager.getInstance().flush(); } // the page is not paused: a video that is being made goes on as long as Android allows
    @Override protected void onDestroy() { if (web != null) { root.removeAllViews(); web.destroy(); web = null; } work.shutdown(); super.onDestroy(); }
}
