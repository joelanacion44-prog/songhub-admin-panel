package app.eksena.studio;

import android.content.Context;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** What the owner has taught the bots, in the form of teach.js of the site: { lang, call, rules: [[text, on]], words: [[word, meaning]], acts: [[what I say, what you do]], skills: [[word, skill]] }. It lies with the usual choices (Mine), so the pages have the same. */
final class Teach {
    static final int RULES = 12, WORDS = 40, ACTS = 15, SKILLS = 60; private Teach() { }
    static JSONObject of(Context c) { return read(Mine.get(c, "teach", "")); }
    static JSONObject read(String text) { try { return new JSONObject(text); } catch (JSONException e) { return new JSONObject(); } }
    static void keep(Context c, JSONObject t) { Mine.put(c, "teach", t.toString()); }
    static List<String[]> list(JSONObject t, String name) { List<String[]> out = new ArrayList<>(); JSONArray a = t.optJSONArray(name); for (int i = 0; a != null && i < a.length(); i++) { JSONArray r = a.optJSONArray(i); if (r != null && !r.optString(0).trim().isEmpty() && !r.optString(1).trim().isEmpty()) out.add(r.optString(2).isEmpty() ? new String[] { r.optString(0), r.optString(1) } : new String[] { r.optString(0), r.optString(1), r.optString(2) }); } return out; }
    static JSONObject with(JSONObject t, String name, List<String[]> rows) { JSONArray a = new JSONArray(); for (String[] r : rows) { JSONArray x = new JSONArray().put(r[0]); if (name.equals("rules")) x.put(r[1].equals("0") ? 0 : 1); else x.put(r[1]); if (r.length > 2) x.put(r[2]); /* where the skill goes: hand, head, … */ a.put(x); } return Chats.set(t, name, a); }
    /** The name of a place on the person, as in PARTS of teach.js. */
    static String part(String id, boolean english) { String[][] all = { { "hand", "sa kamay", "on the hand" }, { "hands", "sa mga kamay", "on both hands" }, { "finger", "sa daliri", "on the finger" }, { "eyes", "sa mata", "on the eyes" }, { "mouth", "sa bibig", "on the mouth" }, { "head", "sa ulo", "on the head" }, { "face", "sa mukha", "on the face" }, { "body", "sa katawan", "on the body" }, { "behind", "sa likod", "behind" } }; for (String[] p : all) if (p[0].equals(id)) return english ? p[2] : p[1]; return ""; }
    static String lang(JSONObject t) { String l = t.optString("lang", "auto"); return l.isEmpty() ? "auto" : l; }
    /** In which language Jarvis listens and answers by himself. */
    static boolean english(JSONObject t, boolean app) { String l = lang(t); return l.equals("en") || l.equals("auto") && app; }
    /** What goes along with a question to the AI, or "" when nothing was taught. */
    static String forAi(JSONObject t) { JSONObject o = new JSONObject(); List<String[]> on = new ArrayList<>(); for (String[] r : list(t, "rules")) if (!r[1].equals("0")) on.add(r); List<String[]> w = list(t, "words"); if (lang(t).equals("auto") && t.optString("call").isEmpty() && on.isEmpty() && w.isEmpty()) return ""; Chats.set(o, "lang", lang(t)); Chats.set(o, "call", t.optString("call")); with(o, "rules", on); with(o, "words", w); return o.toString(); }
    static String plain(String s) { return " " + Normalizer.normalize(s.toLowerCase(Locale.ROOT), Normalizer.Form.NFD).replaceAll("\\p{M}+", "").replaceAll("[^\\p{L}\\p{N}]+", " ").trim() + " "; }
    /** What the owner wants to be done at these words, or null; the longest words that are said win. */
    static String act(JSONObject t, String said) { String s = plain(said), best = null; int most = 0; for (String[] r : list(t, "acts")) { String w = plain(r[0]); if (w.trim().length() > most && s.contains(w)) { most = w.trim().length(); best = r[1]; } } return best; }
    /** What one of the nine cursors was told: { on, much, tint, fav, ban }. */
    static JSONObject cursor(JSONObject t, String id) { JSONObject team = t.optJSONObject("team"), c = team == null ? null : team.optJSONObject(id); return c == null ? new JSONObject() : c; }
    static JSONObject cursor(JSONObject t, String id, int on, int much) { JSONObject team = t.optJSONObject("team"), c = cursor(t, id); if (team == null) team = new JSONObject(); Chats.set(c, "on", on); Chats.set(c, "much", much); boolean usual = on == 1 && much == 1 && c.optString("tint").isEmpty() && (c.optJSONArray("fav") == null || c.optJSONArray("fav").length() == 0) && (c.optJSONArray("ban") == null || c.optJSONArray("ban").length() == 0); if (usual) team.remove(id); else Chats.set(team, id, c); return Chats.set(t, "team", team); }
    private static int size(JSONObject t, String name) { JSONObject o = t.optJSONObject(name); return o == null ? 0 : o.length(); }
    static int many(JSONObject t) { return size(t, "team") + size(t, "edit") + list(t, "rules").size() + list(t, "words").size() + list(t, "acts").size() + list(t, "skills").size(); }
}
