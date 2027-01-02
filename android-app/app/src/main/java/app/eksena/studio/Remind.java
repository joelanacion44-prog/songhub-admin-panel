package app.eksena.studio;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import java.util.Calendar;
import java.util.Locale;

/** A reminder every day at the hour that the person chose, by the phone itself: no internet and no server. */
public final class Remind extends BroadcastReceiver {
    private static final String RING = "app.eksena.studio.RING";
    private static SharedPreferences kept(Context c) { return c.getSharedPreferences("eksena", Context.MODE_PRIVATE); }
    /** Minutes after midnight, or -1 when it is off. */
    static int at(Context c) { return kept(c).getInt("remind", -1); }
    static void set(Context c, int minutes) { kept(c).edit().putInt("remind", minutes).apply(); plan(c); }
    static String clock(int m) { int h = m / 60; return String.format(Locale.US, "%d:%02d %s", h % 12 == 0 ? 12 : h % 12, m % 60, h < 12 ? "AM" : "PM"); }
    static long next(int minutes, long now) { Calendar t = Calendar.getInstance(); t.setTimeInMillis(now); t.set(Calendar.HOUR_OF_DAY, minutes / 60); t.set(Calendar.MINUTE, minutes % 60); t.set(Calendar.SECOND, 0); t.set(Calendar.MILLISECOND, 0); if (t.getTimeInMillis() <= now + 30_000) t.add(Calendar.DAY_OF_MONTH, 1); return t.getTimeInMillis(); }
    private static void plan(Context c) { AlarmManager m = c.getSystemService(AlarmManager.class); PendingIntent p = PendingIntent.getBroadcast(c, 7, new Intent(c, Remind.class).setAction(RING), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT); m.cancel(p); if (at(c) >= 0) m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next(at(c), System.currentTimeMillis()), p); }
    @Override public void onReceive(Context c, Intent i) { if (RING.equals(i.getAction()) && at(c) >= 0) WorkService.remind(c, new Words(c).say("Oras na para gumawa ng video. Buksan ang Eksena.", "Time to make a video. Open Eksena.")); plan(c); } // also after the phone was switched on, and when the clock was changed
}
