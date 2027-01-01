package app.eksena.studio;

import android.animation.ValueAnimator;
import android.content.Context;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;
import android.os.SystemClock;
import android.view.MotionEvent;
import android.view.View;

/** Jarvis, drawn by Android itself: a helmet of light in turning rings, who blinks and looks at the finger. He draws thirty times a second, and not at all when he is not seen. */
final class JarvisView extends View {
    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG); private final RectF box = new RectF(); private boolean busy = false; private float lookX = 0, lookY = 0, toX = 0, toY = 0; private long touched = -9000, drawn = 0, pause = 33; float fixed = -1;
    JarvisView(Context context) { super(context); setContentDescription("Jarvis"); }
    void busy(boolean yes) { busy = yes; invalidate(); }
    @Override public boolean onTouchEvent(MotionEvent e) { toX = Math.max(-1, Math.min(1, e.getX() / getWidth() * 2 - 1)); toY = Math.max(-1, Math.min(1, e.getY() / getHeight() * 2 - 1)); touched = SystemClock.uptimeMillis(); if (e.getActionMasked() == MotionEvent.ACTION_UP) performClick(); return true; }
    @Override public boolean performClick() { return super.performClick(); }

    private void ring(Canvas c, float x, float y, float r, float from, float sweep, float width, int colour) { paint.setShader(null); paint.setStyle(Paint.Style.STROKE); paint.setStrokeWidth(width); paint.setColor(colour); box.set(x - r, y - r, x + r, y + r); c.drawArc(box, from, sweep, false, paint); }
    private void part(Canvas c, float x, float y, float w, float h, float round, int top, int bottom) { paint.setStyle(Paint.Style.FILL); paint.setColor(0xffffffff); paint.setShader(new LinearGradient(0, y - h, 0, y + h, top, bottom, Shader.TileMode.CLAMP)); box.set(x - w, y - h, x + w, y + h); c.drawRoundRect(box, round, round, paint); paint.setShader(null); }

    @Override protected void onDraw(Canvas c) {
        long now = SystemClock.uptimeMillis(); float t = fixed >= 0 ? fixed : now / 1000f % 3600; float x = getWidth() / 2f; float s = Math.min(getWidth() / 2.6f, getHeight() / 2.15f); float y = getHeight() * 0.5f; paint.setStrokeCap(Paint.Cap.ROUND); boolean still = !ValueAnimator.areAnimatorsEnabled();
        if (now - touched > 3500) { toX = (float) Math.sin(t * 0.5) * 0.45f; toY = (float) Math.sin(t * 0.37) * 0.25f; } lookX += (toX - lookX) * 0.16f; lookY += (toY - lookY) * 0.16f; float fast = busy ? 2.6f : 1;
        paint.setStyle(Paint.Style.FILL); paint.setColor(0xffffffff); paint.setShader(new RadialGradient(x, y, s * 1.25f, new int[] { 0x5539a8ff, 0x1a1c7fd0, 0 }, null, Shader.TileMode.CLAMP)); c.drawCircle(x, y, s * 1.25f, paint); paint.setShader(null);
        for (int i = 0; i < 60; i++) { double a = i * Math.PI / 30 + t * 0.05; float r1 = s * 0.98f, r2 = s * (i % 5 == 0 ? 1.05f : 1.015f); paint.setStyle(Paint.Style.STROKE); paint.setStrokeWidth(s * 0.008f); paint.setColor(i % 5 == 0 ? 0xbb39cfff : 0x5539cfff); c.drawLine(x + (float) Math.cos(a) * r1, y + (float) Math.sin(a) * r1, x + (float) Math.cos(a) * r2, y + (float) Math.sin(a) * r2, paint); }
        ring(c, x, y, s * 0.9f, t * 24 * fast, 130, s * 0.022f, Look.BLUE); ring(c, x, y, s * 0.9f, t * 24 * fast + 180, 60, s * 0.022f, 0x8839cfff); ring(c, x, y, s * 0.82f, -t * 36 * fast, 80, s * 0.014f, Look.GOLD); ring(c, x, y, s * 0.82f, -t * 36 * fast + 150, 130, s * 0.008f, 0x668fe6ff);
        float bob = (float) Math.sin(t * 1.4) * s * 0.015f; float hx = x + lookX * s * 0.05f, hy = y + bob + lookY * s * 0.03f;
        for (int side = -1; side <= 1; side += 2) { part(c, hx + side * s * 0.6f, hy + s * 0.02f, s * 0.075f, s * 0.17f, s * 0.06f, 0xffbfe8ff, 0xff3c7fb0); part(c, hx + side * s * 0.62f, hy + s * 0.02f, s * 0.03f, s * 0.08f, s * 0.03f, 0xffffd88a, 0xffc98420); }
        part(c, hx, hy, s * 0.57f, s * 0.52f, s * 0.36f, 0xff5cb9f2, 0xff0d3d6b); part(c, hx, hy - s * 0.4f, s * 0.07f, s * 0.15f, s * 0.07f, 0xffe2f6ff, 0xff7fb6d6); part(c, hx, hy + s * 0.03f, s * 0.5f, s * 0.36f, s * 0.25f, 0xffcfeeff, 0xff5d93b8);
        float fx = hx + lookX * s * 0.03f, fy = hy + s * 0.03f + lookY * s * 0.02f; part(c, fx, fy, s * 0.455f, s * 0.315f, s * 0.21f, 0xff0a2a45, 0xff020a14);
        float blink = t % 4.3f; float open = blink < 0.16f ? Math.max(0.12f, Math.abs(blink / 0.08f - 1)) : 1; float ex = fx + lookX * s * 0.07f, ey = fy - s * 0.03f + lookY * s * 0.06f;
        for (int side = -1; side <= 1; side += 2) { paint.setStyle(Paint.Style.FILL); paint.setColor(0xffffffff); paint.setShader(new RadialGradient(ex + side * s * 0.17f, ey, s * 0.15f, 0x9939cfff, 0, Shader.TileMode.CLAMP)); c.drawCircle(ex + side * s * 0.17f, ey, s * 0.15f, paint); paint.setShader(null); paint.setColor(0xffe6fbff); box.set(ex + side * s * 0.17f - s * 0.05f, ey - s * 0.085f * open, ex + side * s * 0.17f + s * 0.05f, ey + s * 0.085f * open); c.drawRoundRect(box, s * 0.05f, s * 0.05f, paint); }
        for (int i = -4; i <= 4; i++) { float h = s * (0.008f + (busy ? 0.03f * (float) Math.abs(Math.sin(t * 8 + i)) : 0.004f * (4 - Math.abs(i)))); paint.setColor(0xcc7fe6ff); c.drawRect(fx + i * s * 0.026f - s * 0.007f, fy + s * 0.17f - h, fx + i * s * 0.026f + s * 0.007f, fy + s * 0.17f + h, paint); }
        if (fixed < 0 && !still && isShown()) { long late = drawn == 0 ? 0 : now - drawn - pause; if (late > 60) pause = Math.min(1000, pause * 2); else if (late < 25 && pause > 33) pause = Math.max(33, pause * 3 / 4); drawn = now; postInvalidateDelayed(pause); } // a phone that has much to do gets fewer pictures of him
    }
    @Override protected void onVisibilityChanged(View v, int visibility) { super.onVisibilityChanged(v, visibility); drawn = 0; if (visibility == VISIBLE) postInvalidateDelayed(33); }
}
