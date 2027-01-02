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

/** Jarvis, drawn by Android itself: a robot in turning rings, with a face, a body and hands, who listens, thinks and speaks, and looks at the finger. He draws thirty times a second, and not at all when he is not seen. */
final class JarvisView extends View {
    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG); private final RectF box = new RectF(); private boolean busy = false; private float lookX = 0, lookY = 0, toX = 0, toY = 0; private long touched = -9000, drawn = 0, pause = 33; float fixed = -1;
    JarvisView(Context context) { super(context); setContentDescription("Jarvis"); }
    void busy(boolean yes) { busy = yes; invalidate(); }
    @Override public boolean onTouchEvent(MotionEvent e) { toX = Math.max(-1, Math.min(1, e.getX() / getWidth() * 2 - 1)); toY = Math.max(-1, Math.min(1, e.getY() / getHeight() * 2 - 1)); touched = SystemClock.uptimeMillis(); if (e.getActionMasked() == MotionEvent.ACTION_UP) performClick(); return true; }
    @Override public boolean performClick() { return super.performClick(); }

    private void ring(Canvas c, float x, float y, float r, float from, float sweep, float width, int colour) { paint.setShader(null); paint.setStyle(Paint.Style.STROKE); paint.setStrokeWidth(width); paint.setColor(colour); box.set(x - r, y - r, x + r, y + r); c.drawArc(box, from, sweep, false, paint); }
    private void part(Canvas c, float x, float y, float w, float h, float round, int top, int bottom) { paint.setStyle(Paint.Style.FILL); paint.setColor(0xffffffff); paint.setShader(new LinearGradient(0, y - h, 0, y + h, top, bottom, Shader.TileMode.CLAMP)); box.set(x - w, y - h, x + w, y + h); c.drawRoundRect(box, round, round, paint); paint.setShader(null); }

    static final int REST = 0, HEARS = 1, THINKS = 2, SPEAKS = 3; private int mood = REST; private float level = 0, mouth = 0, glad = 1; private long greeted = SystemClock.uptimeMillis();
    /** What he does now: it is seen in his eyes, his mouth, his hands and the rings. */
    void mood(int now) { if (mood == now) return; mood = now; setContentDescription("Jarvis"); invalidate(); }
    int mood() { return mood; }
    /** How loud the person speaks, 0 to 1. */
    void level(float l) { level += (Math.max(0, Math.min(1, l)) - level) * 0.5f; }
    void wave() { greeted = SystemClock.uptimeMillis(); invalidate(); }

    private final android.graphics.Path path = new android.graphics.Path();
    private void hand(Canvas c, float x, float y, float s, float side, float turn) { c.save(); c.translate(x, y); c.rotate(turn); part(c, 0, 0, s * 0.075f, s * 0.085f, s * 0.05f, 0xffd8f1ff, 0xff5f9cc4); for (int f = -1; f <= 1; f++) part(c, f * s * 0.046f, -s * 0.105f, s * 0.018f, s * 0.045f, s * 0.018f, 0xffe6f7ff, 0xff86bfdf); c.save(); c.rotate(side * -52); part(c, 0, -s * 0.095f, s * 0.018f, s * 0.04f, s * 0.018f, 0xffe6f7ff, 0xff86bfdf); c.restore(); paint.setColor(0xaa39cfff); paint.setStyle(Paint.Style.FILL); c.drawCircle(0, 0, s * 0.022f, paint); c.restore(); }
    @Override protected void onDraw(Canvas c) {
        long now = SystemClock.uptimeMillis(); float t = fixed >= 0 ? fixed : now / 1000f % 3600; float x = getWidth() / 2f; float s = Math.min(getWidth() / 2.6f, getHeight() / 2.15f); float y = getHeight() * 0.5f; paint.setStrokeCap(Paint.Cap.ROUND); boolean still = !ValueAnimator.areAnimatorsEnabled(); boolean speaks = mood == SPEAKS, hears = mood == HEARS, thinks = mood == THINKS || busy;
        if (now - touched > 3500) { toX = thinks ? 0.55f : hears ? 0 : (float) Math.sin(t * 0.5) * 0.45f; toY = thinks ? -0.75f : hears ? 0.1f : (float) Math.sin(t * 0.37) * 0.25f; } lookX += (toX - lookX) * 0.16f; lookY += (toY - lookY) * 0.16f; float fast = thinks ? 2.6f : 1; int tone = hears ? 0xff57e39a : speaks ? Look.GOLD : Look.BLUE;
        paint.setStyle(Paint.Style.FILL); paint.setColor(0xffffffff); paint.setShader(new RadialGradient(x, y, s * 1.25f, new int[] { Look.fade(tone, 0x55), Look.fade(tone, 0x1a), 0 }, null, Shader.TileMode.CLAMP)); c.drawCircle(x, y, s * 1.25f, paint); paint.setShader(null);
        for (int i = 0; i < 60; i++) { double a = i * Math.PI / 30 + t * 0.05; float more = hears ? level * 0.16f * (float) Math.abs(Math.sin(i * 1.7 + t * 9)) : speaks ? 0.07f * (float) Math.abs(Math.sin(i * 0.9 + t * 7)) : 0; float r1 = s * 0.98f, r2 = s * ((i % 5 == 0 ? 1.05f : 1.015f) + more); paint.setStyle(Paint.Style.STROKE); paint.setStrokeWidth(s * 0.01f); paint.setColor(Look.fade(tone, i % 5 == 0 || more > 0.02f ? 0xbb : 0x55)); c.drawLine(x + (float) Math.cos(a) * r1, y + (float) Math.sin(a) * r1, x + (float) Math.cos(a) * r2, y + (float) Math.sin(a) * r2, paint); }
        ring(c, x, y, s * 0.94f, t * 24 * fast, 130, s * 0.02f, tone); ring(c, x, y, s * 0.94f, t * 24 * fast + 180, 60, s * 0.02f, Look.fade(tone, 0x88)); ring(c, x, y, s * 0.88f, -t * 36 * fast, 80, s * 0.012f, Look.GOLD); ring(c, x, y, s * 0.88f, -t * 36 * fast + 150, 130, s * 0.007f, 0x668fe6ff);
        float breath = (float) Math.sin(t * 1.4); float bob = breath * s * 0.012f; float hx = x + lookX * s * 0.045f, hy = y - s * 0.17f + bob + lookY * s * 0.03f; float tilt = (float) Math.sin(t * 0.8) * 2 + (hears ? 5 : thinks ? -4 : 0) + (speaks ? (float) Math.sin(t * 3.1) * 2.2f : 0);
        // the body: shoulders, the chest with its light, the neck
        float by = y + s * 0.58f + bob * 0.4f; c.save(); path.reset(); path.addCircle(x, y, s * 0.97f, android.graphics.Path.Direction.CW); c.clipPath(path); part(c, x, by + s * 0.2f, s * 0.46f, s * 0.3f, s * 0.2f, 0xff4aa3dd, 0xff0a2c4f); for (int side = -1; side <= 1; side += 2) part(c, x + side * s * 0.4f, by + s * 0.11f, s * 0.13f, s * 0.15f, s * 0.12f, 0xffa9dcf8, 0xff2f6f9f); part(c, x, by + s * 0.2f, s * 0.27f, s * 0.2f, s * 0.1f, 0xff0d3152, 0xff061626); c.restore();
        float core = s * (0.075f + 0.012f * (speaks ? mouth : (breath + 1) / 2)); paint.setColor(0xffffffff); paint.setStyle(Paint.Style.FILL); paint.setShader(new RadialGradient(x, by + s * 0.13f, core * 2.3f, new int[] { 0xffffffff, tone, 0 }, new float[] { 0, 0.34f, 1 }, Shader.TileMode.CLAMP)); c.drawCircle(x, by + s * 0.13f, core * 2.3f, paint); paint.setShader(null); part(c, x, y + s * 0.36f + bob, s * 0.13f, s * 0.07f, s * 0.05f, 0xff86a9c0, 0xff274a66);
        c.save(); c.rotate(tilt, hx, hy + s * 0.4f); c.scale(0.86f, 0.86f, hx, hy);
        for (int side = -1; side <= 1; side += 2) { part(c, hx + side * s * 0.6f, hy + s * 0.02f, s * 0.075f, s * 0.17f, s * 0.06f, 0xffbfe8ff, 0xff3c7fb0); part(c, hx + side * s * 0.62f, hy + s * 0.02f, s * 0.03f, s * 0.08f, s * 0.03f, Look.mix(tone, Look.WHITE, 0.45f), tone); }
        part(c, hx, hy - s * 0.58f, s * 0.018f, s * 0.08f, s * 0.018f, 0xffcfeeff, 0xff5d93b8); paint.setColor(tone); c.drawCircle(hx, hy - s * 0.67f, s * (0.035f + (hears ? level * 0.03f : 0)), paint);
        part(c, hx, hy, s * 0.57f, s * 0.52f, s * 0.36f, 0xff7ccbfa, 0xff0d3d6b); paint.setColor(0x44ffffff); box.set(hx - s * 0.36f, hy - s * 0.47f, hx + s * 0.1f, hy - s * 0.37f); c.drawRoundRect(box, s * 0.05f, s * 0.05f, paint); part(c, hx, hy + s * 0.03f, s * 0.5f, s * 0.36f, s * 0.25f, 0xffcfeeff, 0xff5d93b8);
        float fx = hx + lookX * s * 0.03f, fy = hy + s * 0.03f + lookY * s * 0.02f; part(c, fx, fy, s * 0.455f, s * 0.315f, s * 0.21f, 0xff0a2a45, 0xff020a14);
        boolean waves = fixed >= 0 || now - greeted < 3600; glad += ((waves || speaks ? 1 : 0.35f) - glad) * 0.12f; float blink = t % 4.3f; float open = blink < 0.16f ? Math.max(0.12f, Math.abs(blink / 0.08f - 1)) : 1; float ex = fx + lookX * s * 0.07f, ey = fy - s * 0.05f + lookY * s * 0.06f; int eye = Look.mix(tone, Look.WHITE, 0.75f); float talk = 0;
        for (int side = -1; side <= 1; side += 2) {
            float qx = ex + side * s * 0.17f; paint.setStyle(Paint.Style.FILL); paint.setColor(0xffffffff); paint.setShader(new RadialGradient(qx, ey, s * 0.15f, Look.fade(tone, 0x99), 0, Shader.TileMode.CLAMP)); c.drawCircle(qx, ey, s * 0.15f, paint); paint.setShader(null);
            if (glad > 0.9f && waves && !hears) { ring(c, qx, ey + s * 0.035f, s * 0.07f, 200, 140, s * 0.04f, eye); } else { paint.setColor(eye); float tall = (hears ? 0.1f : 0.085f) * open; box.set(qx - s * 0.052f, ey - s * tall, qx + s * 0.052f, ey + s * tall); c.drawRoundRect(box, s * 0.05f, s * 0.05f, paint); paint.setColor(0xff06233b); if (open > 0.5f) c.drawCircle(qx + lookX * s * 0.018f, ey + lookY * s * 0.025f, s * 0.021f, paint); paint.setColor(0xffffffff); if (open > 0.5f) c.drawCircle(qx - s * 0.02f, ey - s * 0.04f, s * 0.013f, paint); }
            float up = (hears ? -0.028f : thinks ? (side > 0 ? -0.05f : 0) : -0.008f) * s; paint.setStyle(Paint.Style.STROKE); paint.setStrokeWidth(s * 0.022f); paint.setColor(Look.fade(eye, 0xbb)); c.drawLine(qx - s * 0.06f, ey - s * 0.145f + up + side * s * 0.008f, qx + s * 0.06f, ey - s * 0.145f + up - side * s * 0.008f, paint);
        }
        // the mouth opens and closes as in speech: quick syllables within longer words; at rest it smiles
        if (speaks) { talk = (float) (Math.abs(Math.sin(t * 11.3)) * (0.55 + 0.45 * Math.sin(t * 4.7)) + 0.2 * Math.abs(Math.sin(t * 23.1))); mouth += (Math.max(0.08f, talk) - mouth) * 0.55f; } else mouth += (0 - mouth) * 0.3f; float my = fy + s * 0.145f;
        if (mouth > 0.06f) { paint.setStyle(Paint.Style.FILL); paint.setColor(eye); float w = s * (0.085f - 0.02f * mouth), h = s * (0.014f + 0.055f * mouth); box.set(fx - w, my - h, fx + w, my + h); c.drawRoundRect(box, h, h, paint); paint.setColor(0xff0a2a45); box.set(fx - w * 0.72f, my - h * 0.55f, fx + w * 0.72f, my + h * 0.62f); c.drawRoundRect(box, h * 0.6f, h * 0.6f, paint); } else if (thinks) { for (int i = -1; i <= 1; i++) { paint.setStyle(Paint.Style.FILL); paint.setColor(Look.fade(eye, (int) (120 + 120 * Math.sin(t * 6 + i)))); c.drawCircle(fx + i * s * 0.055f, my, s * 0.018f, paint); } } else { float wide = s * (0.07f + 0.03f * glad); box.set(fx - wide, my - s * 0.07f, fx + wide, my + s * 0.035f); paint.setStyle(Paint.Style.STROKE); paint.setStrokeWidth(s * 0.024f); paint.setColor(eye); c.drawArc(box, 25, 130, false, paint); }
        c.restore();
        // the hands: one waves when he greets, both move while he speaks, one is at the ear when he listens and at the chin when he thinks
        for (int side = -1; side <= 1; side += 2) { float ax = x + side * s * 0.63f, ay = y + s * 0.62f + breath * s * 0.02f, turn = side * 12; if (waves && side > 0) { ax = x + s * 0.74f; ay = y + s * 0.02f; turn = 14 + (float) Math.sin(t * 9) * 20; } else if (speaks) { ax = x + side * s * (0.64f + 0.03f * (float) Math.sin(t * 2.3 + side)); ay = y + s * (0.42f + 0.1f * (float) Math.sin(t * 2.9 + side * 1.4)); turn = side * (18 + 14 * (float) Math.sin(t * 2.1 + side)); } else if (hears && side > 0) { ax = x + s * 0.64f; ay = y - s * 0.08f; turn = -22; } else if (thinks && side < 0) { ax = x - s * 0.24f; ay = y + s * 0.36f; turn = 20; } hand(c, ax, ay, s, side, turn); }
        if (fixed < 0 && !still && isShown()) { long late = drawn == 0 ? 0 : now - drawn - pause; if (late > 60) pause = Math.min(1000, pause * 2); else if (late < 25 && pause > 33) pause = Math.max(33, pause * 3 / 4); drawn = now; postInvalidateDelayed(pause); } // a phone that has much to do gets fewer pictures of him
    }
    @Override protected void onVisibilityChanged(View v, int visibility) { super.onVisibilityChanged(v, visibility); drawn = 0; if (visibility == VISIBLE) postInvalidateDelayed(33); }
}
