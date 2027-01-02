package app.eksena.studio;

import android.app.Activity;
import android.os.Bundle;
import android.util.Log;
import java.io.File;
import java.nio.file.Files;
import java.util.HashMap;
import java.util.Iterator;
import java.util.Map;
import org.json.JSONObject;

/** Debug only: cache/try holds what the page would hand over (call.json and its files); the film becomes cache/try/out.mp4. */
public final class FilmTry extends Activity {
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b); android.content.Context c = getApplicationContext(); getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); new Thread(() -> { long t = System.currentTimeMillis(); int[] last = { 0 }; try {
            File dir = new File(c.getCacheDir(), "try"); JSONObject call = new JSONObject(new String(Files.readAllBytes(new File(dir, "call.json").toPath()))), spec = new JSONObject(new String(Files.readAllBytes(new File(dir, call.getString("spec")).toPath()))), names = spec.getJSONObject("files");
            // The same way as the pages: every file in parts, the film, the Gallery, and back to the page.
            app.eksena.studio.Files files = new app.eksena.studio.Files(c); Films films = new Films(c, files); Map<String, String> keys = new HashMap<>(); for (File f : dir.listFiles()) { if (!f.getName().startsWith("k")) continue; byte[] all = Files.readAllBytes(f.toPath()); String key = files.start(f.getName(), "", true); for (int at = 0; at < all.length; at += 786432) files.part(key, java.util.Arrays.copyOfRange(all, at, Math.min(all.length, at + 786432))); films.take(key, files.whole(key)); keys.put(f.getName(), key); }
            for (Iterator<String> k = names.keys(); k.hasNext(); ) { String n = k.next(); names.put(n, keys.get(names.getString(n))); } String sk = files.start("spec", "", true); files.part(sk, spec.toString().getBytes()); films.take(sk, files.whole(sk)); Object[] got = new Object[2]; java.util.concurrent.CountDownLatch end = new java.util.concurrent.CountDownLatch(1);
            films.start(new JSONObject().put("spec", sk).put("layers", keys.get(call.getString("layers"))).put("sound", keys.get(call.getString("sound"))).put("name", "subok.mp4"), (p) -> { int n = (int) (p * 20); if (n != last[0]) { last[0] = n; Log.i("FilmTry", n * 5 + "%"); } }, (v, e) -> { got[0] = v; got[1] = e; end.countDown(); }); end.await(); if (got[0] == null) throw new Exception(String.valueOf(got[1]));
            try (java.io.InputStream in = films.answer(((JSONObject) got[0]).getString("at")).getData()) { Files.copy(in, new File(dir, "out.mp4").toPath(), java.nio.file.StandardCopyOption.REPLACE_EXISTING); } Log.i("FilmTry", "DONE " + got[0] + " in " + (System.currentTimeMillis() - t) + " ms");
        } catch (Throwable e) { Log.e("FilmTry", "FAILED", e); } }).start();
    }
}
