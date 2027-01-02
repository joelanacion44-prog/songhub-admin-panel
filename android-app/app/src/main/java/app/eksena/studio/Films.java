package app.eksena.studio;

import android.Manifest;
import android.content.ContentResolver;
import android.content.Context;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.webkit.WebResourceResponse;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.json.JSONArray;
import org.json.JSONObject;

/** What the pages hand over for a film, and the one film that is being made. */
final class Films {
    interface Done { void done(Object value, String error); }
    private final Context context; private final Files files; private final File dir; private final Map<String, Film.Source> have = new ConcurrentHashMap<>(); private final Map<String, File> ready = new ConcurrentHashMap<>(); private int count = 0; private volatile boolean stopped = false; private Thread now;
    Films(Context context, Files files) { this.context = context; this.files = files; dir = new File(context.getCacheDir(), "films"); File[] old = dir.listFiles(); if (old != null) for (File f : old) f.delete(); }

    void take(String key, File f) { have.put(key, new Film.Source(f, null)); }
    void drop(JSONArray keys) { for (int i = 0; keys != null && i < keys.length(); i++) { Film.Source s = have.remove(keys.optString(i)); if (s != null && s.file != null) s.file.delete(); } }

    /** The number of a video that the person picked and that the page now wants to hand over: the same size, and the same beginning and end. Else null. */
    @SafeVarargs final synchronized String same(JSONObject o, List<Uri>... lists) {
        long size = o.optLong("size"); byte[] head = Base64.decode(o.optString("head"), Base64.DEFAULT), tail = Base64.decode(o.optString("tail"), Base64.DEFAULT); ContentResolver r = context.getContentResolver(); if (head.length == 0) return null;
        for (List<Uri> list : lists) for (Uri u : new ArrayList<>(list)) try {
            try (Cursor c = r.query(u, new String[] { OpenableColumns.SIZE }, null, null, null)) { if (c == null || !c.moveToFirst() || c.isNull(0) || c.getLong(0) != size) continue; }
            try (android.os.ParcelFileDescriptor d = r.openFileDescriptor(u, "r"); FileInputStream in = new FileInputStream(d.getFileDescriptor())) { if (d.getStatSize() != size || !Arrays.equals(head, read(in, 0, head.length)) || !Arrays.equals(tail, read(in, size - tail.length, tail.length))) continue; }
            String key = "u" + (++count); have.put(key, new Film.Source(null, u)); return key;
        } catch (IOException | RuntimeException e) { /* it can no longer be read there: the page sends it */ }
        return null;
    }
    private static byte[] read(FileInputStream in, long at, int n) throws IOException { in.getChannel().position(at); byte[] b = new byte[n]; int got = 0; while (got < n) { int r = in.read(b, got, n - got); if (r < 0) break; got += r; } return b; }

    void stop() { stopped = true; }
    synchronized void start(JSONObject o, Film.Tell tell, Done done) {
        if (now != null && now.isAlive()) { done.done(null, "May ginagawa pang video"); return; } stopped = false;
        now = new Thread(() -> {
            File to = null; try {
                File spec = have.get(o.getString("spec")).file, layers = have.get(o.getString("layers")).file, sound = have.get(o.getString("sound")).file; JSONObject s = new JSONObject(text(spec)); Map<String, Film.Source> from = new HashMap<>(); JSONObject names = s.getJSONObject("files"); for (Iterator<String> i = names.keys(); i.hasNext(); ) { String k = i.next(); Film.Source f = have.get(names.getString(k)); if (f != null) from.put(k, f); }
                if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("Walang mapaglagyan"); String name = "f" + System.currentTimeMillis() + ".mp4"; to = new File(dir, name); int[] last = { -1 };
                if (!Film.make(context, s, from, layers, sound, to, (p) -> { int n = (int) (p * 100); if (n != last[0]) { last[0] = n; tell.part(p); } }, () -> stopped)) { done.done(null, null); return; }
                String place = "", called = o.optString("name"); if (!called.isEmpty() && (Build.VERSION.SDK_INT >= 29 || context.checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED)) try { place = files.add(to, called, "video/mp4"); } catch (IOException | RuntimeException e) { /* the page still has it */ }
                ready.put(name, to); done.done(new JSONObject().put("at", name).put("place", place), null);
            } catch (Exception | OutOfMemoryError e) { android.util.Log.w("Film", e); if (to != null) to.delete(); done.done(null, e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage()); }
        }, "film"); now.start();
    }
    private static String text(File f) throws IOException { try (InputStream in = new FileInputStream(f)) { byte[] b = new byte[(int) f.length()]; int at = 0; for (int n; at < b.length && (n = in.read(b, at, b.length - at)) > 0; ) at += n; return new String(b, StandardCharsets.UTF_8); } }

    /** The page fetches the film once. */
    WebResourceResponse answer(String name) { File f = ready.remove(name); if (f == null) return Site.none(); try { InputStream in = new FileInputStream(f) { @Override public void close() throws IOException { super.close(); f.delete(); } }; return new WebResourceResponse("video/mp4", null, 200, "OK", Collections.singletonMap("cache-control", "no-store"), in); } catch (IOException e) { return Site.none(); } }
}
