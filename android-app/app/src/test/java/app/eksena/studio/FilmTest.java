package app.eksena.studio;

import static org.junit.Assert.*;

import android.net.Uri;
import android.util.Base64;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.nio.file.Files;
import java.util.Arrays;
import java.util.Collections;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;

/** The parts of the film that need no chip; the film itself is compared with that of the page on an emulator (FilmTry). */
@RunWith(RobolectricTestRunner.class)
public class FilmTest {
    private static float[] at(int turn, float u, float v) { float[] m = Painter.turned(turn); return new float[] { m[0] * u + m[4] * v + m[12], m[1] * u + m[5] * v + m[13] }; }
    @Test public void aTurnedVideoStandsUpright() { // the corner above on the left as it is seen, in the video as it is stored, which counts from below
        assertArrayEquals(new float[] { 0, 1 }, at(0, 0, 0), 0); assertArrayEquals(new float[] { 0, 0 }, at(90, 0, 0), 0); assertArrayEquals(new float[] { 1, 0 }, at(180, 0, 0), 0); assertArrayEquals(new float[] { 1, 1 }, at(270, 0, 0), 0);
        assertArrayEquals(new float[] { 0, 1 }, at(90, 1, 0), 0); assertArrayEquals(new float[] { 1, 0 }, at(90, 0, 1), 0);
    }
    @Test public void whatIsHandedOverIsKeptAndThrownAway() throws Exception {
        android.content.Context c = RuntimeEnvironment.getApplication(); app.eksena.studio.Files files = new app.eksena.studio.Files(c); Films films = new Films(c, files); String key = files.start("layers", "", true); files.part(key, new byte[] { 1, 2, 3 }); File f = files.whole(key); assertArrayEquals(new byte[] { 1, 2, 3 }, Files.readAllBytes(f.toPath())); films.take(key, f); films.drop(new JSONArray().put(key)); assertFalse(f.exists());
        try { files.whole("f99"); fail(); } catch (java.io.IOException e) { /* never opened */ }
        String[] error = { null }; films.start(new JSONObject().put("spec", "none"), (p) -> { }, (v, e) -> error[0] = String.valueOf(e)); for (int i = 0; i < 200 && error[0] == null; i++) Thread.sleep(10); assertNotNull(error[0]); assertNull(films.same(new JSONObject().put("size", 5).put("head", Base64.encodeToString(new byte[] { 1 }, 0)).put("tail", Base64.encodeToString(new byte[] { 1 }, 0)), Collections.singletonList(Uri.parse("content://nobody/1"))));
    }
    @Test public void theRightPictureOfAMoment() { long[] t = { 100, 200, 300 }; assertEquals(100, Reader.wanted(t, 0)); assertEquals(100, Reader.wanted(t, 199)); assertEquals(200, Reader.wanted(t, 200)); assertEquals(300, Reader.wanted(t, 9000)); }
}
