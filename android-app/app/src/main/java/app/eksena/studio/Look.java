package app.eksena.studio;

import android.content.Context;
import android.content.res.ColorStateList;
import android.graphics.Canvas;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.Typeface;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.core.graphics.PathParser;

/** Colours, letters and the small parts that all native screens are built of. */
final class Look {
    static final int NIGHT = 0xff02060d, PANEL = 0xff08182a, PANEL2 = 0xff0d2540, LINE = 0xff17405f, BLUE = 0xff39cfff, GOLD = 0xffffc45a, WHITE = 0xffeefaff, SOFT = 0xffa9c6d8, BAD = 0xffff7a7a;
    /** Every tool has a colour of its own, on its tile, its screen and its buttons. */
    private static final java.util.Map<String, Integer> TONES = new java.util.HashMap<>();
    static { String[] n = { "nodes", "live", "office", "editor", "chat", "photo", "projects", "characters", "record", "voice", "night", "calendar", "youtube", "inbox", "profile", "control", "security", "settings", "setup", "home", "teach" }; int[] t = { 0xff39cfff, 0xffffa64d, 0xff57e39a, 0xffb58cff, 0xff5fe0d0, 0xffff8fc0, 0xffffd24a, 0xff57e39a, 0xffff6b78, 0xff8fb4ff, 0xff9d8bff, 0xffffb35c, 0xffff5f6b, 0xff4fd6a6, 0xff7fd0ff, 0xff8fe06a, 0xffff9a7a, 0xffa9c0d4, 0xff7fb9e8, 0xff39cfff, 0xffffd24a }; for (int i = 0; i < n.length; i++) TONES.put(n[i], t[i]); }
    static int tone(String id) { Integer t = TONES.get(id); return t == null ? BLUE : t; }
    static int mix(int a, int b, float k) { int out = 0xff; for (int s = 16; s >= 0; s -= 8) { int x = a >> s & 255, y = b >> s & 255; out = out << 8 | Math.round(x + (y - x) * k); } return out; }
    static int fade(int c, int alpha) { return c & 0xffffff | Math.min(255, alpha) << 24; }
    static int parse(String hex) { try { return android.graphics.Color.parseColor(hex); } catch (RuntimeException e) { return BLUE; } }
    private final Context context; private final float dp; final Typeface bold; final Typeface half;
    Look(Context context) { this.context = context; dp = context.getResources().getDisplayMetrics().density; bold = context.getResources().getFont(R.font.rajdhani_bold); half = context.getResources().getFont(R.font.rajdhani_semibold); }
    int px(float n) { return Math.round(n * dp); }

    Drawable box(int colour, float round, int line) { GradientDrawable d = new GradientDrawable(); d.setColor(colour); d.setCornerRadius(round * dp); if (line != 0) d.setStroke(px(1), line); return d; }
    Drawable pressed(Drawable below, float round) { return new RippleDrawable(ColorStateList.valueOf(0x3339cfff), below, box(0xffffffff, round, 0)); }

    TextView text(String words, float size, int colour, Typeface face) { TextView t = new TextView(context); t.setText(words); t.setTextSize(TypedValue.COMPLEX_UNIT_SP, size); t.setTextColor(colour); if (face != null) t.setTypeface(face); t.setIncludeFontPadding(false); return t; }
    TextView button(String words, boolean strong, Runnable act) { TextView b = text(words, 17, strong ? 0xff03131f : WHITE, bold); b.setGravity(Gravity.CENTER); b.setMinHeight(px(48)); b.setPadding(px(18), px(8), px(18), px(8)); b.setBackground(pressed(box(strong ? BLUE : PANEL2, 10, strong ? 0 : LINE), 10)); tap(b, act); return b; }
    void tap(View v, Runnable act) { v.setClickable(true); v.setFocusable(true); v.setOnClickListener((x) -> act.run()); v.setAccessibilityDelegate(new View.AccessibilityDelegate() { @Override public void onInitializeAccessibilityNodeInfo(View host, android.view.accessibility.AccessibilityNodeInfo info) { super.onInitializeAccessibilityNodeInfo(host, info); info.setClassName("android.widget.Button"); } }); }
    ImageView icon(String name, int colour, float size) { ImageView i = new ImageView(context); i.setImageDrawable(new Icon(Icons.ALL.get(name), colour, px(size))); i.setScaleType(ImageView.ScaleType.CENTER); return i; }
    /** The sign of a tool on a tile of its own colour. */
    ImageView badge(String icon, int tone, float size) { ImageView i = icon(icon, mix(tone, WHITE, 0.25f), size * 0.54f); GradientDrawable d = new GradientDrawable(GradientDrawable.Orientation.TL_BR, new int[] { mix(NIGHT, tone, 0.46f), mix(NIGHT, tone, 0.2f) }); d.setCornerRadius(size * 0.29f * dp); d.setStroke(px(1), mix(NIGHT, tone, 0.6f)); i.setBackground(d); return i; }
    /** The head of a screen: back, its sign and its name. */
    LinearLayout head(String icon, String title, String back, Runnable act) { return head(icon, tone(icon), title, back, act); }
    LinearLayout head(String icon, int tone, String title, String back, Runnable act) { LinearLayout t = row(LinearLayout.HORIZONTAL); t.setGravity(Gravity.CENTER_VERTICAL); t.setPadding(px(4), px(5), px(12), px(5)); t.setBackgroundColor(0xff040c18); ImageView b = icon("back", WHITE, 26); b.setContentDescription(back); b.setBackground(pressed(null, 24)); tap(b, act); t.addView(b, line(px(48), px(48))); t.addView(badge(icon, tone, 34), line(px(34), px(34))); TextView n = text(title, 20, WHITE, bold); n.setAccessibilityHeading(true); n.setPadding(px(11), 0, 0, 0); n.setMaxLines(1); n.setEllipsize(android.text.TextUtils.TruncateAt.END); t.addView(n, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1)); return t; }
    LinearLayout row(int direction) { LinearLayout l = new LinearLayout(context); l.setOrientation(direction); return l; }

    static LinearLayout.LayoutParams line(int w, int h) { return new LinearLayout.LayoutParams(w, h); }
    LinearLayout.LayoutParams full(float top) { LinearLayout.LayoutParams p = line(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT); p.topMargin = px(top); return p; }
    static FrameLayout.LayoutParams fill() { return new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT); }

    static final class Icon extends Drawable {
        private final Path path; private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG); private final int size;
        Icon(String data, int colour, int size) { this.size = size; path = PathParser.createPathFromPathData(data); Matrix m = new Matrix(); m.setScale(size / 24f, size / 24f); path.transform(m); paint.setStyle(Paint.Style.STROKE); paint.setStrokeWidth(size / 24f * 1.7f); paint.setStrokeCap(Paint.Cap.ROUND); paint.setStrokeJoin(Paint.Join.ROUND); paint.setColor(colour); }
        @Override public void draw(Canvas c) { c.save(); c.translate(getBounds().left, getBounds().top); c.drawPath(path, paint); c.restore(); }
        @Override public int getIntrinsicWidth() { return size; }
        @Override public int getIntrinsicHeight() { return size; }
        @Override public void setAlpha(int alpha) { paint.setAlpha(alpha); }
        @Override public void setColorFilter(android.graphics.ColorFilter f) { paint.setColorFilter(f); }
        @Override public int getOpacity() { return android.graphics.PixelFormat.TRANSLUCENT; }
    }
}
