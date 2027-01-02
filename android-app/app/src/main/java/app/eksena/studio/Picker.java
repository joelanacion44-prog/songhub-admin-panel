package app.eksena.studio;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Outline;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.ViewOutlineProvider;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Which video: one that Eksena made on this phone, one of the Gallery, or a new one. */
final class Picker extends FrameLayout {
    interface Host { void take(Uri uri); void gallery(); void record(); void close(); }
    private final ExecutorService work = Executors.newSingleThreadExecutor(); private final Handler ui = new Handler(Looper.getMainLooper());
    Picker(Context context, Words words, Host host) { this(context, words, host, null); }
    Picker(Context context, Words words, Host host, List<Videos.One> given) {
        super(context); Look look = new Look(context); setBackgroundColor(0xa002060d); setOnClickListener((v) -> host.close()); LinearLayout b = look.row(LinearLayout.VERTICAL); b.setClickable(true); b.setBackground(look.box(Look.PANEL, 22, Look.LINE)); b.setPadding(look.px(16), look.px(16), look.px(16), look.px(18)); LayoutParams p = new LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM); p.topMargin = look.px(90); addView(b, p);
        TextView t = look.text(words.say("Aling video?", "Which video?"), 22, Look.WHITE, look.bold); t.setAccessibilityHeading(true); b.addView(t); b.addView(look.button(words.say("Galing sa Gallery", "From the Gallery"), true, host::gallery), look.full(14)); b.addView(look.button(words.say("Mag-record ng bago", "Record a new one"), false, host::record), look.full(9)); LinearLayout list = look.row(LinearLayout.VERTICAL); ScrollView s = new ScrollView(context); s.setVerticalScrollBarEnabled(false); s.addView(list); b.addView(s, look.full(0)); Videos videos = new Videos(context);
        Runnable[] fill = { null }; List<Videos.One>[] all = new List[] { given }; fill[0] = () -> { if (all[0] == null || all[0].isEmpty()) return; list.addView(look.text(words.say("Gawa ng Eksena", "Made by Eksena"), 17, Look.SOFT, look.bold), look.full(18)); int n = Math.min(12, all[0].size()); for (int i = 0; i < n; i += 4) { LinearLayout r = look.row(LinearLayout.HORIZONTAL); for (int k = 0; k < 4; k++) { LinearLayout.LayoutParams q = new LinearLayout.LayoutParams(0, look.px(108), 1); if (k > 0) q.leftMargin = look.px(8); if (i + k >= n) { r.addView(new View(context), q); continue; } Videos.One v = all[0].get(i + k); ImageView f = new ImageView(context); f.setScaleType(ImageView.ScaleType.CENTER_CROP); f.setBackgroundColor(Look.PANEL2); f.setForeground(look.pressed(null, 10)); f.setContentDescription(v.name); f.setOutlineProvider(new ViewOutlineProvider() { @Override public void getOutline(View x, Outline o) { o.setRoundRect(0, 0, x.getWidth(), x.getHeight(), look.px(10)); } }); f.setClipToOutline(true); look.tap(f, () -> host.take(v.uri)); r.addView(f, q); if (given == null) work.execute(() -> { Bitmap m = videos.picture(v); if (m != null) ui.post(() -> f.setImageBitmap(m)); }); } list.addView(r, look.full(i == 0 ? 10 : 8)); } };
        if (given != null) fill[0].run(); else work.execute(() -> { List<Videos.One> got = videos.all(); ui.post(() -> { all[0] = got; fill[0].run(); }); });
    }
    @Override protected void onDetachedFromWindow() { super.onDetachedFromWindow(); work.shutdownNow(); }
}
