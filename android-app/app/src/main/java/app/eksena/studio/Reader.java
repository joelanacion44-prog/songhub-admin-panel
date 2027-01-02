package app.eksena.studio;

import android.content.Context;
import android.graphics.SurfaceTexture;
import android.media.MediaCodec;
import android.media.MediaExtractor;
import android.media.MediaFormat;
import android.net.Uri;
import android.opengl.GLES11Ext;
import android.opengl.GLES20;
import android.os.Handler;
import android.view.Surface;
import java.io.File;
import java.io.IOException;
import java.nio.ByteBuffer;

/** One video, opened by the chip of the phone: show(time) puts the picture of that moment in its texture. Used on the thread that draws. */
final class Reader {
    private static final long WAIT = 10_000, GIVE_UP = 12_000; // microseconds for one look, milliseconds without any news
    final int texture; final int turn; final float[] matrix = new float[16];
    private final MediaExtractor from = new MediaExtractor(); private MediaCodec codec; private final SurfaceTexture held; private final Surface surface;
    private final MediaCodec.BufferInfo info = new MediaCodec.BufferInfo(); private final Object news = new Object(); private boolean came = false;
    private boolean fedAll = false, ended = false, has = false; private long fed = -1, shown = -1; private int now = -1; private long nowAt; private long[] times; // when every picture of the video begins, in order: known before anything is opened, so no picture has to be held back to see what comes after it

    /** file, or uri when the video can be read where it is. */
    Reader(Context context, File file, Uri uri, Handler ear) throws IOException {
        int[] t = new int[1]; GLES20.glGenTextures(1, t, 0); texture = t[0]; GLES20.glBindTexture(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, texture);
        for (int[] p : new int[][] { { GLES20.GL_TEXTURE_MIN_FILTER, GLES20.GL_LINEAR }, { GLES20.GL_TEXTURE_MAG_FILTER, GLES20.GL_LINEAR }, { GLES20.GL_TEXTURE_WRAP_S, GLES20.GL_CLAMP_TO_EDGE }, { GLES20.GL_TEXTURE_WRAP_T, GLES20.GL_CLAMP_TO_EDGE } }) GLES20.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, p[0], p[1]);
        held = new SurfaceTexture(texture); held.setOnFrameAvailableListener((s) -> { synchronized (news) { came = true; news.notifyAll(); } }, ear); surface = new Surface(held);
        try {
            if (uri != null) from.setDataSource(context, uri, null); else from.setDataSource(file.getPath()); MediaFormat format = null;
            for (int i = 0; i < from.getTrackCount() && format == null; i++) { MediaFormat f = from.getTrackFormat(i); if (String.valueOf(f.getString(MediaFormat.KEY_MIME)).startsWith("video/")) { from.selectTrack(i); format = f; } }
            if (format == null) throw new IOException("No picture in the video"); int light = format.containsKey(MediaFormat.KEY_COLOR_TRANSFER) ? format.getInteger(MediaFormat.KEY_COLOR_TRANSFER) : 0;
            long[] all = new long[1024]; int n = 0; for (long t2 = from.getSampleTime(); t2 >= 0; t2 = from.advance() ? from.getSampleTime() : -1) { if (n == all.length) all = java.util.Arrays.copyOf(all, n * 2); all[n++] = t2; } if (n == 0) throw new IOException("No picture in the video"); times = java.util.Arrays.copyOf(all, n); java.util.Arrays.sort(times); from.seekTo(0, MediaExtractor.SEEK_TO_PREVIOUS_SYNC);
            if (light == MediaFormat.COLOR_TRANSFER_HLG || light == MediaFormat.COLOR_TRANSFER_ST2084) throw new IOException("HDR"); full(format); // the page knows how to make it an ordinary picture
            turn = format.containsKey(MediaFormat.KEY_ROTATION) ? ((format.getInteger(MediaFormat.KEY_ROTATION) % 360) + 360) % 360 : 0; format.setInteger(MediaFormat.KEY_ROTATION, 0); // Painter turns it
            codec = MediaCodec.createDecoderByType(format.getString(MediaFormat.KEY_MIME)); codec.configure(format, surface, null, 0); codec.start();
        } catch (IOException | RuntimeException e) { end(); throw e; }
    }

    // Phones do not agree on how such colours are shown, and the page does it right.
    private static void full(MediaFormat f) throws IOException { if (f.containsKey(MediaFormat.KEY_COLOR_RANGE) && f.getInteger(MediaFormat.KEY_COLOR_RANGE) == MediaFormat.COLOR_RANGE_FULL) throw new IOException("Full range colours"); }
    private boolean pull() throws IOException { // the next picture that is ready, or false at the end
        long since = System.currentTimeMillis();
        while (!ended) {
            if (!fedAll) { int i = codec.dequeueInputBuffer(0); if (i >= 0) { ByteBuffer b = codec.getInputBuffer(i); int size = from.readSampleData(b, 0); if (size < 0) { codec.queueInputBuffer(i, 0, 0, 0, MediaCodec.BUFFER_FLAG_END_OF_STREAM); fedAll = true; } else { long at = from.getSampleTime(); fed = Math.max(fed, at); codec.queueInputBuffer(i, 0, size, at, 0); from.advance(); } since = System.currentTimeMillis(); } }
            int o = codec.dequeueOutputBuffer(info, WAIT); if (o == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) { full(codec.getOutputFormat()); continue; } if (o >= 0) { if ((info.flags & MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0) ended = true; if (info.size > 0) { now = o; nowAt = info.presentationTimeUs; return true; } codec.releaseOutputBuffer(o, false); since = System.currentTimeMillis(); }
            if (System.currentTimeMillis() - since > GIVE_UP) throw new IOException("The video does not open any further");
        }
        return false;
    }
    private void jump(long time) { if (fed >= 0 || ended || fedAll) codec.flush(); /* one that has had nothing yet would lose what it was told about the video */ from.seekTo(time, MediaExtractor.SEEK_TO_PREVIOUS_SYNC); fedAll = ended = has = false; fed = -1; }
    /** The last of them that is not later than time; before the first one: the first. */
    static long wanted(long[] times, long time) { int i = java.util.Arrays.binarySearch(times, time); if (i < 0) i = Math.max(0, -i - 2); return times[i]; }

    /** The last picture that is not later than time (microseconds). */
    void show(long time) throws IOException {
        long want = wanted(times, time); if (has && want == shown) return; if ((has && want < shown) || want > Math.max(fed, 0) + 1_500_000) jump(want); long late = -1;
        while (true) { if (!pull()) break; if (nowAt >= want - 500) break; late = nowAt; codec.releaseOutputBuffer(now, false); now = -1; }
        if (now < 0) { if (has || late < 0) { if (has) return; throw new IOException("No picture at this moment"); } jump(late); while (pull() && nowAt < late) { codec.releaseOutputBuffer(now, false); now = -1; } if (now < 0) throw new IOException("No picture at this moment"); } // the video ends sooner than its list says
        synchronized (news) { came = false; } codec.releaseOutputBuffer(now, true); now = -1; long until = System.currentTimeMillis() + GIVE_UP;
        synchronized (news) { while (!came) { long left = until - System.currentTimeMillis(); if (left <= 0) throw new IOException("The picture did not come"); try { news.wait(left); } catch (InterruptedException e) { Thread.currentThread().interrupt(); throw new IOException("Stopped"); } } }
        held.updateTexImage(); held.getTransformMatrix(matrix); has = true; shown = want;
    }
    void end() { if (codec != null) { try { codec.stop(); } catch (RuntimeException e) { /* it had stopped */ } codec.release(); codec = null; } from.release(); surface.release(); held.release(); GLES20.glDeleteTextures(1, new int[] { texture }, 0); }
}
