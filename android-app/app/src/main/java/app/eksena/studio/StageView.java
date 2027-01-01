package app.eksena.studio;

import android.content.Context;
import android.webkit.WebView;

/** The view of the pages. While a video is made it does not tell the page that it is out of sight, because a page that is not seen is slowed down by Android until it stands still. */
final class StageView extends WebView {
    private boolean keep = false; private int real = VISIBLE;
    StageView(Context context) { super(context); }
    void keep(boolean yes) { if (keep == yes) return; keep = yes; super.onWindowVisibilityChanged(yes ? VISIBLE : real); }
    @Override protected void onWindowVisibilityChanged(int visibility) { real = visibility; super.onWindowVisibilityChanged(keep ? VISIBLE : visibility); }
}
