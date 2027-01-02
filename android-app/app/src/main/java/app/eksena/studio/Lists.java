package app.eksena.studio;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.Base64;
import android.util.LruCache;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** What the native screens list: recipes, bots, cursors and skills, which tools/site.mjs takes from the site itself, and the projects, of which the pages tell. */
final class Lists {
    private final Context context; private final Words words; private JSONObject all; private JSONArray projects; private Bitmap sheet; private final LruCache<String, Bitmap> art = new LruCache<String, Bitmap>(10 << 20) { @Override protected int sizeOf(String k, Bitmap b) { return b.getByteCount(); } };
    Lists(Context context, Words words) { this.context = context; this.words = words; }
    private static String read(InputStream in) throws IOException { try (InputStream i = in) { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[16384]; for (int n; (n = i.read(b)) > 0;) o.write(b, 0, n); return new String(o.toByteArray(), StandardCharsets.UTF_8); } }
    private JSONObject all() { if (all == null) try { all = new JSONObject(read(context.getAssets().open("screens.json"))); } catch (IOException | JSONException e) { all = new JSONObject(); } return all; }
    List<JSONObject> of(String name) { List<JSONObject> out = new ArrayList<>(); JSONArray a = all().optJSONArray(name); for (int i = 0; a != null && i < a.length(); i++) out.add(a.optJSONObject(i)); return out; }
    JSONObject type(String id) { JSONObject t = all().optJSONObject("types"); return t == null ? null : t.optJSONObject(id); }
    String text(JSONObject o, String key) { JSONArray a = o == null ? null : o.optJSONArray(key); return a == null ? "" : a.optString(words.english() ? 1 : 0); }

    Bitmap art(String name) { Bitmap b = art.get(name); if (b != null) return b; try (InputStream in = context.getAssets().open("www/art/" + name + ".webp")) { b = BitmapFactory.decodeStream(in); } catch (IOException e) { return null; } if (b != null) art.put(name, b); return b; }
    /** The sample of a skill by its place in the list: ten in a row, 132 by 190. */
    Bitmap skill(int n) { if (sheet == null) try (InputStream in = context.getAssets().open("skills.webp")) { BitmapFactory.Options o = new BitmapFactory.Options(); o.inPreferredConfig = Bitmap.Config.RGB_565; sheet = BitmapFactory.decodeStream(in, null, o); } catch (IOException e) { return null; } return sheet == null || n < 0 || (n / 10 + 1) * 190 > sheet.getHeight() ? null : Bitmap.createBitmap(sheet, n % 10 * 132, n / 10 * 190, 132, 190); }

    private JSONArray people; private File peopleFile() { return new File(context.getFilesDir(), "characters.json"); }
    void characters(JSONArray list) { people = list == null ? new JSONArray() : list; try (FileOutputStream o = new FileOutputStream(peopleFile())) { o.write(people.toString().getBytes(StandardCharsets.UTF_8)); } catch (IOException e) { /* they are told again next time */ } }
    List<JSONObject> characters() { if (people == null) try { people = new JSONArray(read(new java.io.FileInputStream(peopleFile()))); } catch (IOException | JSONException e) { people = new JSONArray(); } List<JSONObject> out = new ArrayList<>(); for (int i = 0; i < people.length(); i++) if (people.optJSONObject(i) != null) out.add(people.optJSONObject(i)); return out; }
    private File file() { return new File(context.getFilesDir(), "projects.json"); }
    void projects(JSONArray list) { projects = list == null ? new JSONArray() : list; try (FileOutputStream o = new FileOutputStream(file())) { o.write(projects.toString().getBytes(StandardCharsets.UTF_8)); } catch (IOException e) { /* they are told again next time */ } }
    List<JSONObject> projects() { if (projects == null) try { projects = new JSONArray(read(new java.io.FileInputStream(file()))); } catch (IOException | JSONException e) { projects = new JSONArray(); } List<JSONObject> out = new ArrayList<>(); for (int i = 0; i < projects.length(); i++) out.add(projects.optJSONObject(i)); return out; }
    Bitmap picture(JSONObject project) { String t = project.optString("thumb"); int at = t.indexOf(','); if (at < 0) return null; String key = "p" + project.optString("id") + t.length(); Bitmap b = art.get(key); if (b != null) return b; try { byte[] d = Base64.decode(t.substring(at + 1), Base64.DEFAULT); b = BitmapFactory.decodeByteArray(d, 0, d.length); } catch (RuntimeException e) { return null; } if (b != null) art.put(key, b); return b; }
}
