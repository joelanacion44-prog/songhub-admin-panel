package app.eksena.studio;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.MediaCodec;
import android.media.MediaCodecInfo;
import android.media.MediaFormat;
import android.media.MediaMuxer;
import android.net.Uri;
import android.opengl.EGL14;
import android.opengl.EGLConfig;
import android.opengl.EGLContext;
import android.opengl.EGLDisplay;
import android.opengl.EGLExt;
import android.opengl.EGLSurface;
import android.os.Handler;
import android.os.HandlerThread;
import android.view.Surface;
import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.RandomAccessFile;
import java.nio.ByteBuffer;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.BooleanSupplier;
import java.util.zip.Inflater;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** The export of the app. The page wrote down where everything goes in every frame (film-native.js); here the videos are opened, drawn and made into one MP4 by the chips of the phone. */
final class Film {
    interface Tell { void part(float part); }
    /** Where a video or picture is: a file of ours, or still where the person picked it. */
    static final class Source { final File file; final Uri uri; Source(File file, Uri uri) { this.file = file; this.uri = uri; } }
    private static final int RATE = 48000, SOUND = 192000, KEPT = 10; private static final long GIVE_UP = 15_000;

    private final Context context; private final JSONObject spec; private final Map<String, Source> from; private final Tell tell; private final BooleanSupplier stop;
    private final int width, height, fps; private EGLDisplay display = EGL14.EGL_NO_DISPLAY; private EGLContext egl = EGL14.EGL_NO_CONTEXT; private EGLSurface out = EGL14.EGL_NO_SURFACE;
    private MediaCodec coder; private Surface into; private MediaMuxer box; private boolean open = false; private int pictures = -1, sounds = -1; private MediaFormat heardAs; private long ahead = 2048; // a coder of AAC begins with this many numbers of silence, which are left out so that lips and words stay together
    private final List<byte[]> heard = new ArrayList<>(); private final List<Long> heardAt = new ArrayList<>(); private int said = 0;
    private final HandlerThread ear = new HandlerThread("film"); private final Map<String, Reader> readers = new HashMap<>(); private final Map<String, Painter.Tex> still = new HashMap<>(); private RandomAccessFile layers;
    private final LinkedHashMap<Integer, Painter.Tex> shown = new LinkedHashMap<Integer, Painter.Tex>(16, 0.75f, true) { @Override protected boolean removeEldestEntry(Map.Entry<Integer, Painter.Tex> e) { if (size() <= KEPT) return false; Painter.drop(e.getValue()); return true; } };

    private Film(Context context, JSONObject spec, Map<String, Source> from, Tell tell, BooleanSupplier stop) throws JSONException { this.context = context; this.spec = spec; this.from = from; this.tell = tell; this.stop = stop; width = spec.getInt("width"); height = spec.getInt("height"); fps = spec.getInt("fps"); }

    /** Returns false when it was stopped. An exception: this phone or one of the videos cannot be done here, so the page does it. */
    static boolean make(Context context, JSONObject spec, Map<String, Source> from, File layers, File sound, File to, Tell tell, BooleanSupplier stop) throws Exception {
        Film f = new Film(context, spec, from, tell, stop); boolean done = false; try { done = f.run(layers, sound, to); return done; } finally { f.end(); if (!done) to.delete(); }
    }

    private boolean run(File layerFile, File sound, File to) throws Exception {
        ear.start(); hear(sound); if (stop.getAsBoolean()) return false; coder(); chip(); Painter painter = new Painter(spec.getJSONArray("colours")); Painter.Tex f = Painter.target(width, height), spare = Painter.target(width, height), before = null, coming = null, tiny = null; layers = new RandomAccessFile(layerFile, "r");
        box = new MediaMuxer(to.getPath(), MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4); JSONArray frames = spec.getJSONArray("frames"), shapes = spec.getJSONArray("shapes"), all = spec.getJSONArray("layers"); JSONObject videos = spec.getJSONObject("videos"); int count = frames.length(); Map<String, Integer> last = new HashMap<>();
        for (int i = 0; i < count; i++) { JSONArray frame = frames.getJSONArray(i); for (int r = 2; r < frame.length(); r++) last.put(frame.getJSONArray(r).getString(0), i); }
        for (int i = 0; i < count; i++) {
            if (stop.getAsBoolean()) return false; JSONArray frame = frames.getJSONArray(i);
            for (int r = 2; r < frame.length(); r++) { JSONArray want = frame.getJSONArray(r); String key = want.getString(0); Reader reader = readers.get(key); if (reader == null) { Source s = from.get(key); if (s == null) throw new IOException("A video is missing"); reader = new Reader(context, s.file, s.uri, new Handler(ear.getLooper())); readers.put(key, reader); } reader.show(want.getLong(1)); }
            painter.on(f, width, height, true); Painter.Tex target = f; JSONArray ops = shapes.getJSONArray(frame.getInt(0));
            for (int n = 0; n < ops.length(); n++) {
                JSONArray o = ops.getJSONArray(n); String where = o.getString(0);
                if (where.equals("*")) { painter.same(f, spare, width, height, o.getInt(1)); Painter.Tex t = f; f = spare; spare = t; target = f; painter.on(f, width, height, false); continue; }
                if (where.equals("A")) { if (before == null) before = Painter.target(width, height); painter.same(f, before, width, height, 0); target = null; continue; }
                Painter.Tex t = where.equals("F") ? f : where.equals("B") ? coming : tiny; String key = o.getString(1);
                if (key.isEmpty()) { int w = o.getInt(2), h = o.getInt(3); if (t != null && (t.w != w || t.h != h)) { Painter.drop(t); t = null; } if (t == null) t = Painter.target(w, h); if (where.equals("B")) coming = t; else tiny = t; painter.on(t, w, h, true); target = t; continue; }
                if (t == null) throw new IOException("Nothing to draw on"); if (t != target) { painter.on(t, t.w, t.h, false); target = t; }
                Painter.Tex p = null; Reader film = null; int w = 0, h = 0; float[] rgb = null; if (key.equals("#")) rgb = floats(o.getJSONArray(8)); else if (key.equals("A")) p = before; else if (key.equals("B")) p = coming; else if (key.equals("T")) p = tiny; else if (key.startsWith("i")) p = still(key, painter.most()); else { film = readers.get(key); JSONObject v = videos.getJSONObject(key); w = v.getInt("w"); h = v.getInt("h"); }
                if (rgb == null && p == null && film == null) throw new IOException("A picture is missing"); int mask = o.getInt(7); Painter.Tex stencil = mask < 0 ? null : layer(all, mask); float[] at = null; if (mask >= 0) { JSONArray l = all.getJSONArray(mask); at = new float[] { l.getInt(2), l.getInt(3), l.getInt(4), l.getInt(5) }; }
                painter.put(p, film, w, h, floats(o.getJSONArray(2)), floats(o.getJSONArray(3)), (float) o.getDouble(4), o.getInt(5), o.optJSONArray(6) == null ? null : floats(o.getJSONArray(6)), stencil, at, rgb, key.equals("T"), true);
            }
            int over = frame.getInt(1); if (over >= 0) { Painter.Tex words = layer(all, over); JSONArray l = all.getJSONArray(over); if (target != f) painter.on(f, width, height, false); painter.put(words, null, 0, 0, new float[] { l.getInt(4), 0, 0, l.getInt(5), l.getInt(2), l.getInt(3) }, null, 1, 0, null, null, null, null, false, true); }
            painter.same(f, null, width, height, 0); EGLExt.eglPresentationTimeANDROID(display, out, i * 1_000_000_000L / fps); if (!EGL14.eglSwapBuffers(display, out)) throw new IOException("The coder does not take the picture"); drain(false);
            for (Iterator<Map.Entry<String, Reader>> it = readers.entrySet().iterator(); it.hasNext(); ) { Map.Entry<String, Reader> e = it.next(); Integer until = last.get(e.getKey()); if (until == null || until <= i) { e.getValue().end(); it.remove(); } }
            tell.part((i + 1f) / count);
        }
        coder.signalEndOfInputStream(); drain(true); sound(Long.MAX_VALUE); box.stop(); box.release(); box = null; return true;
    }
    private static float[] floats(JSONArray a) throws JSONException { float[] f = new float[a.length()]; for (int i = 0; i < f.length; i++) f[i] = (float) a.getDouble(i); return f; }

    private Painter.Tex still(String key, int most) throws IOException {
        Painter.Tex t = still.get(key); if (t != null) return t; Source s = from.get(key); if (s == null) return null; BitmapFactory.Options o = new BitmapFactory.Options(); o.inJustDecodeBounds = true; BitmapFactory.decodeFile(s.file.getPath(), o); o.inSampleSize = 1; while (Math.max(o.outWidth, o.outHeight) / o.inSampleSize > most) o.inSampleSize *= 2; o.inJustDecodeBounds = false; o.inPreferredColorSpace = android.graphics.ColorSpace.get(android.graphics.ColorSpace.Named.SRGB);
        Bitmap b = BitmapFactory.decodeFile(s.file.getPath(), o); if (b == null) throw new IOException("A picture does not open"); t = Painter.bitmap(b); b.recycle(); still.put(key, t); return t;
    }
    private Painter.Tex layer(JSONArray all, int n) throws Exception {
        Painter.Tex t = shown.get(n); if (t != null) return t; JSONArray l = all.getJSONArray(n); int w = l.getInt(4), h = l.getInt(5); byte[] small = new byte[l.getInt(1)], big = new byte[w * h * 4]; layers.seek(l.getLong(0)); layers.readFully(small); Inflater i = new Inflater(); i.setInput(small); int at = 0; while (at < big.length) { int n2 = i.inflate(big, at, big.length - at); if (n2 <= 0) break; at += n2; } i.end(); if (at != big.length) throw new IOException("The words are damaged");
        ByteBuffer b = ByteBuffer.allocateDirect(big.length); b.put(big).position(0); t = Painter.pixels(b, w, h); shown.put(n, t); return t;
    }

    /* ---------- the coders ---------- */

    private void coder() throws IOException {
        coder = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_VIDEO_AVC); MediaCodecInfo.CodecCapabilities can = coder.getCodecInfo().getCapabilitiesForType(MediaFormat.MIMETYPE_VIDEO_AVC); if (!can.getVideoCapabilities().isSizeSupported(width, height)) throw new IOException("This phone does not make " + width + " x " + height);
        boolean high = false; for (MediaCodecInfo.CodecProfileLevel p : can.profileLevels) high |= p.profile == MediaCodecInfo.CodecProfileLevel.AVCProfileHigh; RuntimeException why = null;
        for (boolean fine : high ? new boolean[] { true, false } : new boolean[] { false }) {
            MediaFormat f = MediaFormat.createVideoFormat(MediaFormat.MIMETYPE_VIDEO_AVC, width, height); f.setInteger(MediaFormat.KEY_COLOR_FORMAT, MediaCodecInfo.CodecCapabilities.COLOR_FormatSurface); f.setInteger(MediaFormat.KEY_BIT_RATE, can.getVideoCapabilities().getBitrateRange().clamp(spec.optInt("bitrate", 8_000_000))); f.setInteger(MediaFormat.KEY_FRAME_RATE, fps); f.setInteger(MediaFormat.KEY_I_FRAME_INTERVAL, 2);
            f.setInteger(MediaFormat.KEY_COLOR_STANDARD, MediaFormat.COLOR_STANDARD_BT709); f.setInteger(MediaFormat.KEY_COLOR_RANGE, MediaFormat.COLOR_RANGE_LIMITED); f.setInteger(MediaFormat.KEY_COLOR_TRANSFER, MediaFormat.COLOR_TRANSFER_SDR_VIDEO); if (fine) f.setInteger(MediaFormat.KEY_PROFILE, MediaCodecInfo.CodecProfileLevel.AVCProfileHigh);
            try { coder.configure(f, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE); why = null; break; } catch (RuntimeException e) { why = e; coder.release(); coder = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_VIDEO_AVC); }
        }
        if (why != null) throw why; into = coder.createInputSurface(); coder.start();
    }
    private void chip() throws IOException {
        display = EGL14.eglGetDisplay(EGL14.EGL_DEFAULT_DISPLAY); int[] v = new int[2]; if (!EGL14.eglInitialize(display, v, 0, v, 1)) throw new IOException("No graphics chip"); EGLConfig[] c = new EGLConfig[1]; int[] n = new int[1];
        EGL14.eglChooseConfig(display, new int[] { EGL14.EGL_RED_SIZE, 8, EGL14.EGL_GREEN_SIZE, 8, EGL14.EGL_BLUE_SIZE, 8, EGL14.EGL_ALPHA_SIZE, 8, EGL14.EGL_RENDERABLE_TYPE, EGL14.EGL_OPENGL_ES2_BIT, 0x3142 /* for a video */, 1, EGL14.EGL_NONE }, 0, c, 0, 1, n, 0); if (n[0] == 0) throw new IOException("No graphics chip");
        egl = EGL14.eglCreateContext(display, c[0], EGL14.EGL_NO_CONTEXT, new int[] { EGL14.EGL_CONTEXT_CLIENT_VERSION, 2, EGL14.EGL_NONE }, 0); out = EGL14.eglCreateWindowSurface(display, c[0], into, new int[] { EGL14.EGL_NONE }, 0); if (!EGL14.eglMakeCurrent(display, out, out, egl)) throw new IOException("No graphics chip");
    }
    private final MediaCodec.BufferInfo info = new MediaCodec.BufferInfo();
    private void drain(boolean all) throws IOException {
        long since = System.currentTimeMillis();
        while (true) {
            int o = coder.dequeueOutputBuffer(info, all ? 10_000 : 0);
            if (o == MediaCodec.INFO_TRY_AGAIN_LATER) { if (!all) return; if (System.currentTimeMillis() - since > GIVE_UP) throw new IOException("The video does not end"); continue; }
            if (o == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) { pictures = box.addTrack(coder.getOutputFormat()); if (heardAs != null) sounds = box.addTrack(heardAs); box.start(); open = true; continue; } if (o < 0) continue; since = System.currentTimeMillis();
            ByteBuffer b = coder.getOutputBuffer(o); if ((info.flags & MediaCodec.BUFFER_FLAG_CODEC_CONFIG) == 0 && info.size > 0) { if (!open) throw new IOException("The coder gave no shape"); sound(info.presentationTimeUs); b.position(info.offset); b.limit(info.offset + info.size); box.writeSampleData(pictures, b, info); }
            boolean end = (info.flags & MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0; coder.releaseOutputBuffer(o, false); if (end) return;
        }
    }
    private void sound(long until) { if (sounds < 0) return; MediaCodec.BufferInfo i = new MediaCodec.BufferInfo(); while (said < heard.size() && heardAt.get(said) <= until) { byte[] d = heard.get(said); i.set(0, d.length, heardAt.get(said), MediaCodec.BUFFER_FLAG_KEY_FRAME); box.writeSampleData(sounds, ByteBuffer.wrap(d), i); heard.set(said, null); said++; } }

    // The sound is small when it is coded, so all of it is made first and waits.
    private void hear(File pcm) throws IOException {
        if (pcm.length() < 4) return; MediaCodec c = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_AUDIO_AAC); MediaCodec.BufferInfo i = new MediaCodec.BufferInfo(); byte[] part = new byte[16384]; long done = 0, made = 0; boolean fed = false;
        try (InputStream in = new BufferedInputStream(new FileInputStream(pcm), 1 << 18)) {
            MediaFormat f = MediaFormat.createAudioFormat(MediaFormat.MIMETYPE_AUDIO_AAC, RATE, 2); f.setInteger(MediaFormat.KEY_AAC_PROFILE, MediaCodecInfo.CodecProfileLevel.AACObjectLC); f.setInteger(MediaFormat.KEY_BIT_RATE, SOUND); f.setInteger(MediaFormat.KEY_MAX_INPUT_SIZE, part.length); c.configure(f, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE); c.start(); long since = System.currentTimeMillis();
            while (!stop.getAsBoolean()) {
                if (!fed) { int n = c.dequeueInputBuffer(0); if (n >= 0) { ByteBuffer b = c.getInputBuffer(n); b.clear(); int want = Math.min(part.length, b.remaining()) & ~3, got = 0; while (got < want) { int r = in.read(part, got, want - got); if (r < 0) break; got += r; } got &= ~3; b.put(part, 0, got); long at = done / 4 * 1_000_000 / RATE; done += got; fed = got < want; c.queueInputBuffer(n, 0, got, at, fed ? MediaCodec.BUFFER_FLAG_END_OF_STREAM : 0); } }
                int o = c.dequeueOutputBuffer(i, 5000); if (o == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) { heardAs = c.getOutputFormat(); if (heardAs.containsKey("encoder-delay") && heardAs.getInteger("encoder-delay") > 0) ahead = heardAs.getInteger("encoder-delay"); continue; } if (o < 0) { if (System.currentTimeMillis() - since > GIVE_UP) throw new IOException("The sound does not go on"); continue; } since = System.currentTimeMillis();
                if ((i.flags & MediaCodec.BUFFER_FLAG_CODEC_CONFIG) == 0 && i.size > 0) { byte[] d = new byte[i.size]; ByteBuffer b = c.getOutputBuffer(o); b.position(i.offset); b.get(d); long at = (made++ * 1024L - ahead) * 1_000_000 / RATE; if (at < -1_000) at = -1; else at = Math.max(0, at); if (at >= 0) { if (!heardAt.isEmpty()) at = Math.max(at, heardAt.get(heardAt.size() - 1) + 1); heard.add(d); heardAt.add(at); } } boolean end = (i.flags & MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0; c.releaseOutputBuffer(o, false); if (end) return;
            }
        } finally { try { c.stop(); } catch (RuntimeException e) { /* it had stopped */ } c.release(); }
    }

    private void end() {
        for (Reader r : readers.values()) try { r.end(); } catch (RuntimeException e) { /* the next one */ } readers.clear(); if (coder != null) { try { coder.stop(); } catch (RuntimeException e) { /* it had stopped */ } coder.release(); } if (box != null) try { box.release(); } catch (RuntimeException e) { /* nothing was in it */ }
        if (display != EGL14.EGL_NO_DISPLAY) { EGL14.eglMakeCurrent(display, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_CONTEXT); if (out != EGL14.EGL_NO_SURFACE) EGL14.eglDestroySurface(display, out); if (egl != EGL14.EGL_NO_CONTEXT) EGL14.eglDestroyContext(display, egl); EGL14.eglReleaseThread(); }
        if (into != null) into.release(); if (layers != null) try { layers.close(); } catch (IOException e) { /* read only */ } ear.quitSafely();
    }
}
