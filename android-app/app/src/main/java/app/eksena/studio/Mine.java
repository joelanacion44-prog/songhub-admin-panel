package app.eksena.studio;

import android.content.Context;
import android.content.SharedPreferences;
import java.util.Iterator;
import org.json.JSONException;
import org.json.JSONObject;

/** The usual choices for videos, the same as on the page Settings: the pages keep them in their own storage, so what is changed here is put there before the next page reads them. */
final class Mine {
    private Mine() { }
    private static SharedPreferences kept(Context c) { return c.getSharedPreferences("mine", Context.MODE_PRIVATE); }
    static JSONObject all(Context c) { try { return new JSONObject(kept(c).getString("values", "{}")); } catch (JSONException e) { return new JSONObject(); } }
    static String get(Context c, String key, String usual) { String v = all(c).optString(key, null); return v == null ? usual : v; }
    static void put(Context c, String key, String value) { try { kept(c).edit().putString("values", all(c).put(key, value).toString()).putLong("at", System.currentTimeMillis()).apply(); } catch (JSONException e) { throw new IllegalStateException(e); } }
    /** What a page tells: it counts unless something newer was chosen here, which that page has not seen. */
    static void told(Context c, JSONObject values, long at) { if (values == null || at < kept(c).getLong("at", 0)) return; JSONObject mine = all(c); String tongue = mine.optString("_lang", null); try { if (tongue != null) values.put("_lang", tongue); } catch (JSONException e) { return; } kept(c).edit().putString("values", values.toString()).apply(); }
    static void tongue(Context c, boolean english) { JSONObject v = all(c); if (!v.has("_lang")) return; try { kept(c).edit().putString("values", v.put("_lang", english ? "en" : "tl").toString()).apply(); } catch (JSONException e) { throw new IllegalStateException(e); } }
    private static String safe(String json) { return json.replace("<", "\\u003c").replace("\u2028", "\\u2028").replace("\u2029", "\\u2029"); }
    /** The script that every page runs first. */
    static String script(Context c) {
        long at = kept(c).getLong("at", 0); if (at == 0) return ""; JSONObject v = all(c), plain = new JSONObject(); try { for (Iterator<String> i = v.keys(); i.hasNext();) { String k = i.next(); if (!k.startsWith("_") && !k.equals("teach")) plain.put(k, v.get(k)); } } catch (JSONException e) { return ""; } String safe = safe(plain.toString()); String tongue = v.optString("_lang", ""), teach = v.has("teach") ? safe(JSONObject.quote(v.optString("teach"))) : "";
        return "(()=>{try{const s=localStorage,at=" + at + ";if(Number(s.getItem('mine-at')||0)>=at)return;let o={};try{o=JSON.parse(s.getItem('editor-settings'))||{}}catch{}s.setItem('editor-settings',JSON.stringify({...o,..." + safe + "}));" + (tongue.isEmpty() ? "" : "s.setItem('site-lang','" + (tongue.equals("en") ? "en" : "tl") + "');") + (teach.isEmpty() ? "" : "s.setItem('editor-teach'," + teach + ");") + "s.setItem('mine-at',String(at))}catch{}})();\n";
    }
}
