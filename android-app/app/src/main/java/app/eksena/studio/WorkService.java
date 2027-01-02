package app.eksena.studio;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.drawable.Icon;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;

/** Keeps the app alive while a video is made, also when the person goes to another app, with a notification that tells how far it is. */
public final class WorkService extends Service {
    private static final String NOW = "work", END = "done", CALL = "remind"; private static final int ID = 1, ENDED = 2, REMIND = 3; private static final String TEXT = "text";
    private PowerManager.WakeLock lock; private static boolean wanted = false, running = false; // one thread: the screen's

    static void start(Context c, String text) { Intent i = new Intent(c, WorkService.class).putExtra(TEXT, text); wanted = true; try { c.startForegroundService(i); } catch (RuntimeException e) { /* Android does not allow it now: it goes on as long as the app is seen */ } }
    // Android ends an app that stops a service before it has shown its notification, so one that is still starting stops itself.
    static void stop(Context c) { wanted = false; if (running) c.stopService(new Intent(c, WorkService.class)); }
    static boolean runs() { return running; }
    static void tell(Context c, String text) { channels(c); c.getSystemService(NotificationManager.class).notify(ID, build(c, NOW, text, true)); }
    static void ended(Context c, String text) { channels(c); c.getSystemService(NotificationManager.class).notify(ENDED, build(c, END, text, false)); }
    static void remind(Context c, String text) { channels(c); c.getSystemService(NotificationManager.class).notify(REMIND, build(c, CALL, text, false)); }
    static void seen(Context c) { c.getSystemService(NotificationManager.class).cancel(ENDED); c.getSystemService(NotificationManager.class).cancel(REMIND); }

    private static void channels(Context c) { Words w = new Words(c); NotificationManager m = c.getSystemService(NotificationManager.class); m.createNotificationChannel(new NotificationChannel(NOW, w.say("Habang gumagawa ng video", "While a video is made"), NotificationManager.IMPORTANCE_LOW)); m.createNotificationChannel(new NotificationChannel(CALL, w.say("Araw-araw na paalala", "Daily reminder"), NotificationManager.IMPORTANCE_DEFAULT)); m.createNotificationChannel(new NotificationChannel(END, w.say("Kapag tapos na", "When it is done"), NotificationManager.IMPORTANCE_DEFAULT)); }
    private static Notification build(Context c, String channel, String text, boolean going) {
        PendingIntent open = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class).setAction(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT); Look look = new Look(c); int size = look.px(24); android.graphics.Bitmap b = android.graphics.Bitmap.createBitmap(size, size, android.graphics.Bitmap.Config.ARGB_8888); new Look.Icon(Icons.ALL.get("videos"), 0xffffffff, size).draw(new android.graphics.Canvas(b));
        Notification.Builder n = new Notification.Builder(c, channel).setSmallIcon(Icon.createWithBitmap(b)).setContentTitle("Eksena").setContentText(text).setContentIntent(open).setColor(Look.BLUE).setOngoing(going).setOnlyAlertOnce(going).setAutoCancel(!going); if (going) n.setProgress(0, 0, true); return n.build();
    }
    @Override public int onStartCommand(Intent intent, int flags, int id) {
        channels(this); String text = intent == null ? null : intent.getStringExtra(TEXT); Notification n = build(this, NOW, text == null ? "" : text, true); if (Build.VERSION.SDK_INT >= 29) startForeground(ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC); else startForeground(ID, n); running = true; if (!wanted) { stopSelf(); return START_NOT_STICKY; }
        if (lock == null) { lock = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "eksena:work"); lock.acquire(3 * 60 * 60 * 1000L); } return START_NOT_STICKY;
    }
    @Override public void onDestroy() { if (lock != null && lock.isHeld()) lock.release(); lock = null; running = false; super.onDestroy(); }
    @Override public IBinder onBind(Intent intent) { return null; }
}
