package app.eksena.studio;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import androidx.core.content.FileProvider;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;

import java.util.Map;

/** Files that come out of the page in parts: to the Gallery or Downloads, or into a folder from which another app may take them. Used from one thread only. */
final class Files {
    private static final class Open { OutputStream out; Uri uri; File file; String type; String place; }
    private final Context context;
    private final Map<String, Open> open = new java.util.concurrent.ConcurrentHashMap<>();
    private int count = 0;

    Files(Context context) { this.context = context; clear(new File(context.getCacheDir(), "shared")); }

    private static void clear(File f) { File[] list = f.listFiles(); if (list != null) for (File c : list) clear(c); f.delete(); }
    static String clean(String name) { String s = name.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", " ").replaceAll("\\.{2,}", ".").replaceAll("^[. ]+", "").trim(); if (s.length() > 120) s = s.substring(0, 60) + s.substring(s.length() - 60); return s.isEmpty() ? "eksena" : s; }

    String start(String name, String type, boolean share) throws IOException {
        Open o = new Open(); String key = "f" + (++count); name = clean(name); int semi = type.indexOf(';'); o.type = (semi < 0 ? type : type.substring(0, semi)).trim(); if (o.type.isEmpty()) o.type = "application/octet-stream";
        if (share) { File dir = new File(context.getCacheDir(), "shared/" + key); if (!dir.mkdirs() && !dir.isDirectory()) throw new IOException("Walang mapaglagyan"); o.file = new File(dir, name); o.out = new FileOutputStream(o.file); }
        else {
            boolean video = o.type.startsWith("video/"); boolean image = o.type.startsWith("image/") && !o.type.contains("svg"); boolean sound = o.type.startsWith("audio/"); String folder = video ? Environment.DIRECTORY_MOVIES : image ? Environment.DIRECTORY_PICTURES : sound ? Environment.DIRECTORY_MUSIC : Environment.DIRECTORY_DOWNLOADS; o.place = video || image ? "Gallery (Eksena)" : sound ? "Music/Eksena" : "Downloads/Eksena";
            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues v = new ContentValues(); v.put(MediaStore.MediaColumns.DISPLAY_NAME, name); v.put(MediaStore.MediaColumns.MIME_TYPE, o.type); v.put(MediaStore.MediaColumns.RELATIVE_PATH, folder + "/Eksena"); v.put(MediaStore.MediaColumns.IS_PENDING, 1);
                Uri to = video ? MediaStore.Video.Media.EXTERNAL_CONTENT_URI : image ? MediaStore.Images.Media.EXTERNAL_CONTENT_URI : sound ? MediaStore.Audio.Media.EXTERNAL_CONTENT_URI : MediaStore.Downloads.EXTERNAL_CONTENT_URI; ContentResolver r = context.getContentResolver(); o.uri = r.insert(to, v); if (o.uri == null) throw new IOException("Hindi mabuksan ang Gallery"); o.out = r.openOutputStream(o.uri);
            } else { File dir = new File(Environment.getExternalStoragePublicDirectory(folder), "Eksena"); if (!dir.mkdirs() && !dir.isDirectory()) throw new IOException("Walang pahintot sa storage"); File f = new File(dir, name); int dot = name.lastIndexOf('.'); for (int i = 2; f.exists(); i++) f = new File(dir, dot > 0 ? name.substring(0, dot) + " " + i + name.substring(dot) : name + " " + i); o.file = f; o.out = new FileOutputStream(f); }
            if (o.out == null) throw new IOException("Hindi mabuksan ang file");
        }
        open.put(key, o); return key;
    }
    private Open get(String key) throws IOException { Open o = open.get(key); if (o == null) throw new IOException("Nawala ang file"); return o; }
    void part(String key, byte[] data) throws IOException { get(key).out.write(data); }
    String keep(String key) throws IOException {
        Open o = get(key); o.out.close(); open.remove(key);
        if (Build.VERSION.SDK_INT >= 29) { ContentValues v = new ContentValues(); v.put(MediaStore.MediaColumns.IS_PENDING, 0); context.getContentResolver().update(o.uri, v, null, null); } else MediaScannerConnection.scanFile(context, new String[] { o.file.getPath() }, new String[] { o.type }, null);
        return o.place;
    }
    void drop(String key) throws IOException { Open o = open.remove(key); if (o == null) return; try { o.out.close(); } catch (IOException ignored) { /* it goes away */ } if (o.file != null) o.file.delete(); else context.getContentResolver().delete(o.uri, null, null); }
    /** A file that came in parts, ready to be read here. */
    File whole(String key) throws IOException { Open o = get(key); o.out.close(); open.remove(key); if (o.file == null) throw new IOException("Nawala ang file"); return o.file; }
    /** Puts a finished file in the Gallery and says where. */
    String add(File f, String name, String type) throws IOException { String key = start(name, type, false); try (java.io.InputStream in = new java.io.FileInputStream(f)) { OutputStream out = get(key).out; byte[] b = new byte[1 << 18]; for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n); return keep(key); } catch (IOException e) { drop(key); throw e; } }
    /** The address and the kind of a file that is ready to be shared. */
    Object[] shared(String key) throws IOException { Open o = get(key); o.out.close(); open.remove(key); return new Object[] { FileProvider.getUriForFile(context, context.getPackageName() + ".files", o.file), o.type }; }
}
