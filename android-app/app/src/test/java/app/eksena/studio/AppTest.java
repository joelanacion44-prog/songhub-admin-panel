package app.eksena.studio;

import static org.junit.Assert.*;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.webkit.WebResourceResponse;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.InputStream;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;

@RunWith(RobolectricTestRunner.class) @Config(sdk = { 28, 34 })
public class AppTest {
    private Context context; private Site site;
    @Before public void start() { context = RuntimeEnvironment.getApplication(); site = new Site(context.getAssets()); }
    private static byte[] all(InputStream in) throws Exception { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[8192]; for (int n; (n = in.read(b)) > 0;) o.write(b, 0, n); return o.toByteArray(); }
    private WebResourceResponse get(String path) { return site.answer(Uri.parse(Site.ORIGIN + path), "GET"); }

    @Test public void everyPageIsInTheApp() throws Exception {
        String[] names = context.getAssets().list("www"); int pages = 0; for (String n : names) { if (!n.endsWith(".html")) continue; pages++; WebResourceResponse r = get("/" + n + "?x=1#y"); assertNotNull(n, r); assertEquals("text/html", r.getMimeType()); assertEquals("utf-8", r.getEncoding()); assertTrue(n, new String(all(r.getData()), "UTF-8").contains("/app-bridge.js")); } assertEquals(19, pages); // with app-hand.html
        assertArrayEquals(all(get("/").getData()), all(get("/index.html").getData())); assertEquals("text/javascript", get("/app-bridge.js").getMimeType()); assertEquals("text/javascript", get("/vendor/three.js").getMimeType()); assertEquals("text/css", get("/jarvis.css").getMimeType()); assertEquals("image/png", get("/logo-512.png").getMimeType()); assertEquals("application/json", get("/art/things-1.json").getMimeType());
        assertTrue(get("/settings.html").getResponseHeaders().get("content-security-policy").contains("script-src 'self'")); assertNull(get("/nodes.html").getResponseHeaders().get("content-security-policy"));
    }
    @Test public void theServerPartIsAskedOnTheInternet() {
        for (String p : new String[] { "/api/box", "/oauth/youtube?code=a", "/.well-known/assetlinks.json", "/../rules.json", "/not-there.js" }) assertNull(p, get(p)); assertNull(site.answer(Uri.parse(Site.ORIGIN + "/index.html"), "POST")); assertNull(site.answer(Uri.parse("https://example.com/index.html"), "GET")); assertNull(site.answer(Uri.parse("http://" + Site.HOST + "/index.html"), "GET"));
        assertTrue(Site.isOurs(Uri.parse(Site.ORIGIN + "/x"))); assertFalse(Site.isOurs(Uri.parse("https://" + Site.HOST + ".evil.com/"))); assertFalse(Site.isOurs(Uri.parse("https://" + Site.HOST + "@evil.com/")));
    }
    @Test public void fontsAreInTheApp() throws Exception {
        WebResourceResponse r = site.answer(Uri.parse("https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,400..900&family=JetBrains+Mono:wght@400..800&family=Rajdhani:wght@500;600;700&display=swap"), "GET"); assertNotNull(r); String css = new String(all(r.getData()), "UTF-8"); int at = css.indexOf("https://fonts.gstatic.com"); WebResourceResponse f = site.answer(Uri.parse(css.substring(at, css.indexOf(')', at))), "GET"); assertNotNull(f); assertEquals("*", f.getResponseHeaders().get("access-control-allow-origin")); assertEquals("wOF2", new String(all(f.getData()), 0, 4, "US-ASCII"));
    }
    @Test public void filesForOtherApps() throws Exception {
        Files files = new Files(context); String key = files.start("../../a:b?.mp4", "video/mp4; codecs=avc1", true); files.part(key, new byte[] { 1, 2 }); files.part(key, new byte[] { 3 }); Object[] f = files.shared(key); Uri uri = (Uri) f[0]; assertEquals("video/mp4", f[1]); assertEquals("app.eksena.studio.files", uri.getAuthority()); assertFalse(uri.toString().contains("..")); File dir = new File(context.getCacheDir(), "shared/" + key); assertEquals(1, dir.list().length); assertEquals(3, dir.listFiles()[0].length());
        try { files.part(key, new byte[1]); fail(); } catch (java.io.IOException e) { /* closed */ } String gone = files.start("x.txt", "", true); files.drop(gone); assertEquals(0, new File(context.getCacheDir(), "shared/" + gone).list().length); assertEquals("eksena", Files.clean("///")); assertEquals("a.png", Files.clean("..a.png")); assertTrue(Files.clean(new String(new char[400]).replace('\0', 'x') + ".mp4").endsWith(".mp4"));
    }
    @Test public void savedToTheGallery() throws Exception {
        if (android.os.Build.VERSION.SDK_INT >= 29) return; Files files = new Files(context); String key = files.start("v.mp4", "video/mp4", false); files.part(key, new byte[] { 5, 6 }); assertEquals("Gallery (Eksena)", files.keep(key)); String two = files.start("v.mp4", "video/mp4", false); files.part(two, new byte[] { 7 }); files.keep(two);
        File dir = new File(android.os.Environment.getExternalStoragePublicDirectory(android.os.Environment.DIRECTORY_MOVIES), "Eksena"); assertEquals(2, new File(dir, "v.mp4").length()); assertEquals(1, new File(dir, "v 2.mp4").length()); // the first is not written over
    }
    @Test public void signInComesBackToTheApp() {
        for (String p : new String[] { "/oauth/youtube?code=a&state=b", "/oauth/facebook?code=a" }) assertEquals("app.eksena.studio", new Intent(Intent.ACTION_VIEW, Uri.parse(Site.ORIGIN + p)).addCategory(Intent.CATEGORY_BROWSABLE).resolveActivity(context.getPackageManager()).getPackageName()); assertNull(new Intent(Intent.ACTION_VIEW, Uri.parse(Site.ORIGIN + "/index.html")).addCategory(Intent.CATEGORY_BROWSABLE).resolveActivity(context.getPackageManager()));
    }
}
