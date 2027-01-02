package app.eksena.studio;

import android.content.Context;
import android.os.SystemClock;
import android.view.MotionEvent;
import android.widget.ScrollView;
import android.widget.TextView;

/** The script that rolls while the camera records. A finger can move it, and it goes on from there. */
final class Prompter extends ScrollView {
    final TextView text; private float at = 0; private int words = 0; private int speed = 130; private boolean goes = false; private boolean held = false; private long last = 0; private final Runnable step = this::step;
    Prompter(Context context, Look look) { super(context); setVerticalScrollBarEnabled(false); setBackgroundColor(0xa602060d); setVerticalFadingEdgeEnabled(false); text = look.text("", 26, Look.WHITE, look.bold); text.setLineSpacing(0, 1.25f); text.setPadding(look.px(20), look.px(18), look.px(20), look.px(170)); addView(text); }
    void show(String script, int size, int perMinute) { String t = script.trim(); words = t.isEmpty() ? 0 : t.split("\\s+").length; speed = perMinute; text.setText(t); text.setTextSize(size); setVisibility(t.isEmpty() ? GONE : VISIBLE); }
    boolean runs() { return goes; }
    void top() { at = 0; scrollTo(0, 0); }
    void go(boolean on) { goes = on && words > 0; removeCallbacks(step); last = SystemClock.uptimeMillis(); at = getScrollY(); if (goes) postOnAnimation(step); }
    /** How many pixels a second: so that all words have passed in the time it takes to say them. */
    float pace() { int tall = text.getHeight() - text.getPaddingTop() - text.getPaddingBottom(); return words == 0 ? 0 : tall / (words * 60f / speed); }
    private void step() { if (!goes) return; long now = SystemClock.uptimeMillis(); if (!held) { at = Math.min(Math.max(0, text.getHeight() - getHeight()), at + pace() * Math.min(200, now - last) / 1000f); scrollTo(0, Math.round(at)); } last = now; postOnAnimationDelayed(step, 24); } // thirty times a second is smooth for letters, and leaves the phone its strength
    @Override public boolean onTouchEvent(MotionEvent e) { int a = e.getActionMasked(); if (a == MotionEvent.ACTION_DOWN) held = true; boolean r = super.onTouchEvent(e); if (a == MotionEvent.ACTION_UP || a == MotionEvent.ACTION_CANCEL) { held = false; at = getScrollY(); last = SystemClock.uptimeMillis(); } return r; }
    @Override public void fling(int velocity) { /* it stays where the finger leaves it */ }
}
