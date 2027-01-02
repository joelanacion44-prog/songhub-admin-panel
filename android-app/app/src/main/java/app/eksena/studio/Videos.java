package app.eksena.studio;

import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.Context;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.media.ThumbnailUtils;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Size;
import java.io.File;
import java.util.ArrayList;
import java.util.List;

/** The videos that Eksena has saved on this phone, newest first. */
final class Videos {
    static final class One { final Uri uri; final String name; final long size, seconds, at; final String path; One(Uri uri, String name, long size, long ms, long at, String path) { this.uri = uri; this.name = name; this.size = size; this.seconds = Math.round(ms / 1000.0); this.at = at; this.path = path; } }
    private final Context context;
    Videos(Context context) { this.context = context; }

    @SuppressWarnings("deprecation") List<One> all() {
        List<One> out = new ArrayList<>(); ContentResolver r = context.getContentResolver(); boolean now = Build.VERSION.SDK_INT >= 29; String where = now ? MediaStore.Video.Media.RELATIVE_PATH + " LIKE ?" : MediaStore.Video.Media.DATA + " LIKE ?"; String like = now ? Environment.DIRECTORY_MOVIES + "/Eksena/%" : "%/" + Environment.DIRECTORY_MOVIES + "/Eksena/%";
        String[] what = { MediaStore.Video.Media._ID, MediaStore.Video.Media.DISPLAY_NAME, MediaStore.Video.Media.SIZE, MediaStore.Video.Media.DURATION, MediaStore.Video.Media.DATE_ADDED, MediaStore.Video.Media.DATA };
        try (Cursor c = r.query(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, what, where, new String[] { like }, MediaStore.Video.Media.DATE_ADDED + " DESC")) { while (c != null && c.moveToNext()) out.add(new One(ContentUris.withAppendedId(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, c.getLong(0)), c.getString(1) == null ? "video" : c.getString(1), c.getLong(2), c.getLong(3), c.getLong(4), c.getString(5))); } catch (RuntimeException e) { /* without permission there is nothing to show */ }
        return out;
    }
    @SuppressWarnings("deprecation") Bitmap picture(One v) { try { return Build.VERSION.SDK_INT >= 29 ? context.getContentResolver().loadThumbnail(v.uri, new Size(360, 480), null) : ThumbnailUtils.createVideoThumbnail(v.path, MediaStore.Images.Thumbnails.MINI_KIND); } catch (Exception e) { return null; } }
    boolean remove(One v) { try { if (Build.VERSION.SDK_INT < 29 && v.path != null) new File(v.path).delete(); return context.getContentResolver().delete(v.uri, null, null) > 0; } catch (RuntimeException e) { return false; } }
    static String bare(String name) { return name.replaceAll("\\.[A-Za-z0-9]{2,4}$", ""); }
    /** Gives a video of the app another name; its end stays. */
    boolean rename(One v, String name) {
        String end = v.name.contains(".") ? v.name.substring(v.name.lastIndexOf('.')) : ".mp4"; String clean = name.replaceAll("[\\\\/:*?\"<>|\\n\\r]", " ").replaceAll("\\s+", " ").trim(); if (clean.isEmpty()) return false; if (clean.length() > 80) clean = clean.substring(0, 80).trim(); android.content.ContentValues c = new android.content.ContentValues(); c.put(MediaStore.Video.Media.DISPLAY_NAME, clean + end);
        try { if (Build.VERSION.SDK_INT < 29 && v.path != null) { File to = new File(new File(v.path).getParentFile(), clean + end); if (to.exists() || !new File(v.path).renameTo(to)) return false; c.put(MediaStore.Video.Media.DATA, to.getPath()); } return context.getContentResolver().update(v.uri, c, null, null) > 0; } catch (RuntimeException e) { return false; }
    }
    static String size(long bytes) { return bytes >= 1e9 ? String.format(java.util.Locale.US, "%.1f GB", bytes / 1e9) : String.format(java.util.Locale.US, "%.1f MB", bytes / 1e6); }
    static String length(long s) { return String.format(java.util.Locale.US, "%d:%02d", s / 60, s % 60); }
}
