package app.eksena.studio;

import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.WebResourceResponse;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import org.json.JSONObject;

/** The pages of Eksena, out of the app itself. What is not in the app (the server part under /api and /oauth) is left to the internet. */
final class Site {
    static final String HOST = "video-caption-editor-fawn.vercel.app";
    static final String ORIGIN = "https://" + HOST;
    private static final Map<String, String> TYPES = new HashMap<>();
    static {
        String[] list = { "html", "text/html", "js", "text/javascript", "css", "text/css", "json", "application/json", "svg", "image/svg+xml", "webp", "image/webp", "png", "image/png", "jpg", "image/jpeg", "txt", "text/plain", "wasm", "application/wasm", "mp3", "audio/mpeg", "wav", "audio/wav", "woff2", "font/woff2" };
        for (int i = 0; i < list.length; i += 2) TYPES.put(list[i], list[i + 1]);
    }
    private final AssetManager assets;
    private final JSONObject rules;

    Site(AssetManager assets) {
        this.assets = assets;
        JSONObject read = new JSONObject();
        try (InputStream in = assets.open("rules.json")) { read = new JSONObject(new String(all(in), StandardCharsets.UTF_8)); } catch (Exception e) { throw new IllegalStateException("The app is not complete", e); }
        rules = read;
    }

    static boolean isOurs(Uri uri) { return "https".equals(uri.getScheme()) && HOST.equals(uri.getHost()); }

    /** The answer out of the app, or null: then the internet is asked. */
    WebResourceResponse answer(Uri uri, String method) {
        if (!"GET".equals(method) || !"https".equals(uri.getScheme()) || uri.getHost() == null) return null;
        if (uri.getHost().equals("fonts.googleapis.com") || uri.getHost().equals("fonts.gstatic.com")) return font(uri);
        if (!isOurs(uri)) return null;
        String path = uri.getPath() == null || uri.getPath().equals("/") ? "/index.html" : uri.getPath();
        if (path.contains("..") || path.startsWith("/api/") || path.startsWith("/oauth/") || path.startsWith("/.well-known/")) return null;
        String last = path.substring(path.lastIndexOf('/') + 1); int dot = last.lastIndexOf('.'); String type = dot < 0 ? null : TYPES.get(last.substring(dot + 1).toLowerCase(Locale.ROOT));
        InputStream in; try { in = assets.open("www" + path, AssetManager.ACCESS_STREAMING); } catch (IOException e) { return null; }
        Map<String, String> head = new HashMap<>(); head.put("x-content-type-options", "nosniff"); head.put("x-frame-options", "SAMEORIGIN"); head.put("referrer-policy", "strict-origin-when-cross-origin"); head.put("cache-control", "no-cache"); head.put("cross-origin-opener-policy", "same-origin-allow-popups");
        String rule = rules.optString(path, ""); if (!rule.isEmpty()) head.put("content-security-policy", rule);
        if (type == null) type = "application/octet-stream"; boolean words = type.startsWith("text/") || type.endsWith("json") || type.endsWith("xml");
        return new WebResourceResponse(type, words ? "utf-8" : null, 200, "OK", head, in);
    }

    private WebResourceResponse font(Uri uri) {
        try {
            byte[] sum = MessageDigest.getInstance("SHA-256").digest(uri.toString().getBytes(StandardCharsets.UTF_8)); StringBuilder name = new StringBuilder(); for (int i = 0; i < 16; i++) name.append(String.format(Locale.ROOT, "%02x", sum[i]));
            InputStream in = assets.open("fonts/" + name); Map<String, String> head = new HashMap<>(); head.put("access-control-allow-origin", "*"); head.put("cache-control", "max-age=604800"); boolean css = "fonts.googleapis.com".equals(uri.getHost());
            return new WebResourceResponse(css ? "text/css" : "font/woff2", css ? "utf-8" : null, 200, "OK", head, in);
        } catch (Exception e) { return null; }
    }

    static WebResourceResponse none() { return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", new HashMap<>(), new ByteArrayInputStream(new byte[0])); }

    private static byte[] all(InputStream in) throws IOException { ByteArrayOutputStream out = new ByteArrayOutputStream(); byte[] part = new byte[8192]; for (int n; (n = in.read(part)) > 0;) out.write(part, 0, n); return out.toByteArray(); }
}
