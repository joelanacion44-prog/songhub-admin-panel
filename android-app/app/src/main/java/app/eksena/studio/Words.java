package app.eksena.studio;

import android.content.Context;
import android.content.SharedPreferences;

/** The language of the native part follows the one that was chosen on the pages: Tagalog unless it is English. */
final class Words {
    private final SharedPreferences kept;
    Words(Context context) { kept = context.getSharedPreferences("eksena", Context.MODE_PRIVATE); }
    boolean english() { return kept.getBoolean("english", false); }
    /** True when it is another language than before. */
    boolean set(boolean english) { if (english == english()) return false; kept.edit().putBoolean("english", english).apply(); return true; }
    String say(String tagalog, String english) { return english() ? english : tagalog; }
}
