package app.eksena.studio;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PathMeasure;
import android.graphics.RadialGradient;
import android.graphics.Shader;
import android.os.SystemClock;
import android.view.HapticFeedbackConstants;
import android.view.View;
import androidx.core.graphics.PathParser;

/** The opening of the app: light draws the E of Eksena, its middle bar comes in as a play sign, a wave goes out, and the name stands. About two seconds; a touch skips it. */
final class SplashView extends View {
    static final long LASTS = 2150;
    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG); private final Path spine = new Path(), play = PathParser.createPathFromPathData("M196 205c0-15 16-24 29-17l126 53c16 7 16 23 0 30l-126 53c-13 7-29-2-29-17z"), part = new Path(); private final PathMeasure line; private final Look look; private final Runnable end; private long began = 0; private boolean gone = false, felt = false; float fixed = -1; // the tests look at one moment
    SplashView(Context context, Runnable end) { super(context); this.end = end; look = new Look(context); spine.moveTo(372, 126); spine.lineTo(134, 126); spine.lineTo(134, 386); spine.lineTo(372, 386); line = new PathMeasure(spine, false); setBackgroundColor(Look.NIGHT); setContentDescription("Eksena"); setClickable(true); setOnClickListener((v) -> leave()); }
    private static float part(float t, float from, float to) { float k = Math.max(0, Math.min(1, (t - from) / (to - from))); return k * k * (3 - 2 * k); }
    private static float pop(float k) { float x = k - 1; return k <= 0 ? 0 : 1 + 2.7f * x * x * x + 1.7f * x * x; }
    private void leave() { if (gone) return; gone = true; animate().alpha(0).scaleX(1.08f).scaleY(1.08f).setDuration(260).withEndAction(end).start(); }

    @Override protected void onDraw(Canvas c) {
        long now = SystemClock.uptimeMillis(); if (began == 0) began = now; float t = fixed >= 0 ? fixed : (now - began) / 1000f; float w = getWidth(), h = getHeight(); float size = Math.min(w, h) * 0.5f, x = w / 2, y = h * 0.43f; paint.setStyle(Paint.Style.FILL);
        float glow = part(t, 0.1f, 1.2f); paint.setColor(0xffffffff); paint.setShader(new RadialGradient(x, y, size * 1.15f, new int[] { (int) (0x66 * glow) << 24 | 0x2aa9ff, (int) (0x22 * glow) << 24 | 0x6f4dff, 0 }, null, Shader.TileMode.CLAMP)); c.drawCircle(x, y, size * 1.15f, paint); paint.setShader(null);
        for (int i = 0; i < 26; i++) { double a = i * 2.39996; float in = part(t, 0.02f * i, 0.5f + 0.02f * i); float far = size * (1.5f - 0.95f * in) * (0.8f + (i % 5) * 0.09f); paint.setColor(i % 4 == 0 ? Look.GOLD : Look.BLUE); paint.setAlpha((int) (200 * in * (1 - part(t, 0.75f, 1.15f)))); c.drawCircle(x + (float) Math.cos(a) * far, y + (float) Math.sin(a) * far, size * 0.012f * (1 + i % 3), paint); } // specks of light that come together
        c.save(); c.translate(x - size / 2, y - size / 2); c.scale(size / 512, size / 512); float drawn = part(t, 0.25f, 0.95f); if (drawn > 0) { part.reset(); line.getSegment(0, line.getLength() * drawn, part, true); paint.setStyle(Paint.Style.STROKE); paint.setStrokeCap(Paint.Cap.ROUND); paint.setStrokeJoin(Paint.Join.ROUND); paint.setColor(0xffffffff); paint.setShader(new LinearGradient(100, 92, 406, 420, new int[] { 0xff7ff0ff, 0xff2aa9ff, 0xff6f4dff }, null, Shader.TileMode.CLAMP)); paint.setAlpha(46); paint.setStrokeWidth(110); c.drawPath(part, paint); paint.setAlpha(255); paint.setStrokeWidth(68); c.drawPath(part, paint); paint.setShader(null);
            if (drawn < 1) { float[] at = new float[2]; line.getPosTan(line.getLength() * drawn, at, null); paint.setStyle(Paint.Style.FILL); paint.setShader(new RadialGradient(at[0], at[1], 92, 0xffffffff, 0x00ffffff, Shader.TileMode.CLAMP)); c.drawCircle(at[0], at[1], 92, paint); paint.setShader(null); } }
        float in = pop(Math.max(0, Math.min(1, (t - 0.9f) / 0.38f))); if (in > 0) { c.save(); c.translate(280 - (1 - Math.min(1, in)) * 120, 256); c.scale(in, in); c.translate(-280, -256); paint.setStyle(Paint.Style.FILL); paint.setColor(0xffffffff); paint.setShader(new LinearGradient(196, 185, 360, 300, 0xfffff0b0, 0xffff9a3c, Shader.TileMode.CLAMP)); c.drawPath(play, paint); paint.setShader(null); c.restore(); } c.restore();
        float wave = Math.max(0, Math.min(1, (t - 1.12f) / 0.7f)); if (wave > 0 && wave < 1) { paint.setStyle(Paint.Style.STROKE); for (int i = 0; i < 2; i++) { float k = Math.max(0, wave - i * 0.16f); if (k <= 0) continue; paint.setColor(i == 0 ? 0xffbfefff : Look.GOLD); paint.setAlpha((int) (190 * (1 - k) * (1 - k))); paint.setStrokeWidth(size * 0.03f * (1 - k) + 1); c.drawCircle(x, y, size * (0.45f + k * 1.1f), paint); } if (!felt && fixed < 0) { felt = true; performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY); } }
        paint.setStyle(Paint.Style.FILL); paint.setTypeface(look.bold); paint.setTextSize(size * 0.31f); String name = "Eksena"; float wide = paint.measureText(name), at = x - wide / 2, base = y + size * 0.93f; for (int i = 0; i < name.length(); i++) { String l = name.substring(i, i + 1); float k = part(t, 1.15f + i * 0.055f, 1.5f + i * 0.055f); paint.setColor(Look.WHITE); paint.setAlpha((int) (255 * k)); c.drawText(l, at, base + (1 - k) * size * 0.14f, paint); at += paint.measureText(l); }
        float say = part(t, 1.5f, 1.85f); paint.setTypeface(look.half); paint.setTextSize(size * 0.092f); paint.setTextAlign(Paint.Align.CENTER); paint.setColor(0xffa9d8ee); paint.setAlpha((int) (255 * say)); c.drawText(new Words(getContext()).say("Gumawa, mag-edit at mag-post ng video", "Make, edit and post videos"), x, base + size * 0.17f, paint); paint.setTextAlign(Paint.Align.LEFT);
        if (fixed >= 0) return; if (now - began > LASTS) leave(); else postInvalidateOnAnimation();
    }
}
