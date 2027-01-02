package app.eksena.studio;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.Handler;
import android.os.Looper;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import org.json.JSONException;
import org.json.JSONObject;

/** What the server knows of the account: asked when a screen needs it, and kept, so that the last answer is there at once and also without internet. */
final class Status {
    interface Ear { void now(JSONObject got, No wrong); }
    interface Seen { void now(Bitmap b); }
    /** Why there is no new answer. */
    static final class No { final String words; final boolean sign, shut, lost; No(String words, boolean sign, boolean shut, boolean lost) { this.words = words; this.sign = sign; this.shut = shut; this.lost = lost; } }
    private static Status one; private final File file; private final Handler ui = new Handler(Looper.getMainLooper()); private final ExecutorService net = Work.of(3), disk = Work.of(1); private JSONObject kept; private final Map<String, Bitmap> pictures = new HashMap<>();
    static synchronized Status of(Context c) { if (one == null) one = new Status(c.getApplicationContext()); return one; }
    static synchronized void forget() { one = null; }
    private Status(Context c) { file = new File(c.getFilesDir(), "status.json"); try { kept = new JSONObject(new String(Files.readAllBytes(file.toPath()), StandardCharsets.UTF_8)); } catch (IOException | JSONException e) { kept = new JSONObject(); } }
    JSONObject get(String key) { JSONObject o = kept.optJSONObject(key); return o == null ? null : o.optJSONObject("v"); }
    long at(String key) { JSONObject o = kept.optJSONObject(key); return o == null ? 0 : o.optLong("at"); }
    private void keep(String key, JSONObject v) { try { kept.put(key, new JSONObject().put("at", System.currentTimeMillis()).put("v", v)); save(); } catch (JSONException e) { throw new IllegalStateException(e); } }
    private void save() { byte[] out = kept.toString().getBytes(StandardCharsets.UTF_8); disk.execute(() -> { try (FileOutputStream o = new FileOutputStream(file)) { o.write(out); } catch (IOException e) { /* it is asked again next time */ } }); }
    /** After signing out: nothing of the account stays on the phone. */
    void clear() { kept = new JSONObject(); save(); pictures.clear(); }
    /** key: under which it is kept, or null for a deed. */
    void ask(String key, JSONObject body, Ear ear) {
        net.execute(() -> { JSONObject got = null; No wrong = null; try { got = Server.way.ask("/api/box", body); } catch (IOException e) { wrong = new No("", false, false, true); } catch (Server.No e) { wrong = new No(e.getMessage(), e.signIn, e.shut, false); } JSONObject g = got; No w = wrong; ui.post(() -> { if (g != null && key != null) keep(key, g); ear.now(g, w); }); });
    }
    static JSONObject body(Object... pairs) { try { JSONObject o = new JSONObject(); for (int i = 0; i < pairs.length; i += 2) o.put((String) pairs[i], pairs[i + 1]); return o; } catch (JSONException e) { throw new IllegalStateException(e); } }
    /** A picture of YouTube, or one that is written in the answer itself. */
    void picture(String url, Seen seen) {
        Bitmap b = pictures.get(url); if (b != null) { seen.now(b); return; } if (url.startsWith("data:")) { int at = url.indexOf(','); if (at < 0) return; try { byte[] d = android.util.Base64.decode(url.substring(at + 1), android.util.Base64.DEFAULT); b = BitmapFactory.decodeByteArray(d, 0, d.length); } catch (RuntimeException e) { return; } if (b != null) { pictures.put(url, b); seen.now(b); } return; }
        if (!url.matches("https://(i\\.ytimg\\.com|yt3\\.ggpht\\.com|yt3\\.googleusercontent\\.com)/.*")) return;
        net.execute(() -> { Bitmap got = null; try { HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection(); c.setConnectTimeout(9000); c.setReadTimeout(12000); try (InputStream in = c.getInputStream()) { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] q = new byte[8192]; for (int n; (n = in.read(q)) > 0 && o.size() < 1_500_000;) o.write(q, 0, n); BitmapFactory.Options s = new BitmapFactory.Options(); s.inSampleSize = o.size() > 60000 ? 2 : 1; got = BitmapFactory.decodeByteArray(o.toByteArray(), 0, o.size(), s); } finally { c.disconnect(); } } catch (IOException | RuntimeException e) { return; } Bitmap g = got; if (g != null) ui.post(() -> { if (pictures.size() > 60) pictures.clear(); pictures.put(url, g); seen.now(g); }); });
    }
}
