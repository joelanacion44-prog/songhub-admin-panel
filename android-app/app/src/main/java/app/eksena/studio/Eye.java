package app.eksena.studio;

import android.net.Uri;
import android.view.View;

/** What the recorder wants of a camera. The phone's own is in Lens; the tests have one of their own. */
interface Eye {
    interface Ear { void time(long ms); /** uri is null when nothing was kept; wrong is null when all went well. */ void done(Uri uri, String name, long ms, long size, String wrong); }
    interface Ready { void then(String wrong); }
    View view();
    void open(boolean front, int lines, Ready then);
    void start(String name, boolean sound, Ear ear);
    void hold(boolean still);
    void stop();
    boolean light(boolean on);
    void bright(float part); // -1 to 1
    void near(float times);
    boolean both(); // a camera in front and one behind
    void seen(boolean on); // whether the app is in sight
    void close();
}
