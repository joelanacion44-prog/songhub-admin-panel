package app.eksena.studio;

import android.webkit.CookieManager;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import org.json.JSONException;
import org.json.JSONObject;

/** Asks the server of Eksena, as the person who is signed in on the pages: the sign-in is a cookie that the app shares with them. */
final class Server {
    /** The server answered, and it was a no. signIn: the person has to sign in first. */
    static final class No extends Exception { final boolean signIn; boolean shut = false; /* the store of the accounts is closed, so nobody can sign in: then the password of the editor opens the AI */ No(String words, boolean signIn) { super(words); this.signIn = signIn; } }
    interface Way { JSONObject ask(String path, JSONObject body) throws IOException, No; }
    interface Key { long open(String password) throws IOException, No; }
    static Way way = (path, body) -> send(path, body, "@owner"); static Key key = Server::open; // the tests put their own in its place
    private Server() { }

    /** IOException: the server was not reached. */
    private static JSONObject send(String path, JSONObject body, String password) throws IOException, No {
        HttpURLConnection c = (HttpURLConnection) new URL(Site.ORIGIN + path).openConnection();
        try {
            c.setRequestMethod("POST"); c.setConnectTimeout(15000); c.setReadTimeout(75000); c.setInstanceFollowRedirects(false); c.setDoOutput(true); c.setRequestProperty("content-type", "application/json"); c.setRequestProperty("accept", "application/json"); c.setRequestProperty("user-agent", "EksenaApp/" + BuildConfig.VERSION_NAME + " (Android)"); c.setRequestProperty("origin", Site.ORIGIN); c.setRequestProperty("x-editor-password", URLEncoder.encode(password, "UTF-8").replace("+", "%20"));
            String cookies = CookieManager.getInstance().getCookie(Site.ORIGIN); if (cookies != null) c.setRequestProperty("cookie", cookies);
            byte[] out = body.toString().getBytes(StandardCharsets.UTF_8); c.setFixedLengthStreamingMode(out.length); c.getOutputStream().write(out); int status = c.getResponseCode();
            for (Map.Entry<String, List<String>> h : c.getHeaderFields().entrySet()) if ("set-cookie".equalsIgnoreCase(h.getKey())) for (String v : h.getValue()) CookieManager.getInstance().setCookie(Site.ORIGIN, v);
            try { return read(status, text(status < 400 ? c.getInputStream() : c.getErrorStream())); } catch (No no) { no.shut = c.getHeaderField("x-storage-closed") != null; throw no; }
        } finally { c.disconnect(); }
    }
    /** The right password makes this phone known to the server by a cookie, until the time that comes back. The password itself is not kept. */
    private static long open(String password) throws IOException, No { try { return send("/api/box", new JSONObject().put("action", "deviceKeep"), password).optLong("until"); } catch (JSONException e) { throw new IllegalStateException(e); } }
    static JSONObject read(int status, String text) throws No {
        JSONObject o = null; try { o = new JSONObject(text); } catch (JSONException e) { /* not an answer of ours */ } if (status == 200 && o != null) return o;
        String words = o == null ? "" : o.optString("error"); if (words.isEmpty()) words = status == 403 || status == 429 ? "Abala ang server ngayon. Subukan ulit mamaya." : "Nagka-error ang server (" + status + ")."; throw new No(words, status == 401);
    }
    private static String text(InputStream in) throws IOException { if (in == null) return ""; ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[8192]; for (int n; (n = in.read(b)) > 0 && o.size() < 2_000_000;) o.write(b, 0, n); return new String(o.toByteArray(), StandardCharsets.UTF_8); }
}
