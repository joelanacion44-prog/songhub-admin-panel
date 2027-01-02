package app.eksena.studio;

import android.opengl.GLES11Ext;
import android.opengl.GLES20;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.FloatBuffer;
import org.json.JSONArray;
import org.json.JSONException;

/** Draws on the graphics chip what tape.js wrote down. Every place counts from the corner above on the left, as on a page. */
final class Painter {
    /** A picture on the chip; straight: its colours are not yet multiplied by how clear they are. */
    static final class Tex { int id, frame, w, h; boolean straight; }
    private static final int STEPS = 8; // MOST_STEPS of tape.js
    private static final String VERTEX = "attribute vec2 p;uniform vec4 m;uniform vec2 o;uniform vec2 size;uniform float up;varying vec2 v;varying vec2 at;void main(){v=p;at=vec2(m.x*p.x+m.z*p.y+o.x,m.y*p.x+m.w*p.y+o.y);vec2 g=at/size*2.-1.;gl_Position=vec4(g.x,g.y*up,0.,1.);}";
    private static String fragment(boolean video) {
        return (video ? "#extension GL_OES_EGL_image_external : require\n" : "") + "precision highp float;varying vec2 v;varying vec2 at;uniform " + (video ? "samplerExternalOES" : "sampler2D") + " t;uniform sampler2D k;uniform vec4 uv;uniform mat4 st;uniform vec2 foot;uniform vec2 len;uniform vec4 clip;uniform vec4 stencil;uniform float shaped;uniform float alpha;uniform float straight;uniform float flat_;uniform vec4 rgb;uniform float soft;uniform vec2 dots;uniform float count;uniform mat3 c[" + STEPS + "];uniform float d[" + STEPS + "];"
            + "vec4 one(vec2 p){" + (video ? "return texture2D(t,(st*vec4(p,0.,1.)).xy);" : "vec4 x=texture2D(t,p);if(straight>.5)x.rgb*=x.a;return x;") + "}"
            // a soft enlargement (B-spline) for the blurred background
            + "vec4 smooth_(vec2 p){vec2 q=p*dots-.5;vec2 f=fract(q);q-=f;vec2 f2=f*f,f3=f2*f;vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f2+3.*f3)/6.,w2=(1.+3.*f+3.*f2-3.*f3)/6.,w3=f3/6.;vec2 g0=w0+w1,g1=w2+w3;vec2 a=(q-.5+w1/g0)/dots,b=(q+1.5+w3/g1)/dots;return (one(a)*g0.x+one(vec2(b.x,a.y))*g1.x)*g0.y+(one(vec2(a.x,b.y))*g0.x+one(b)*g1.x)*g1.y;}"
            + "void main(){vec4 x;if(flat_>.5)x=vec4(rgb.rgb*rgb.a,rgb.a);else{vec2 p=mix(uv.xy,uv.zw,v);if(soft>.5)x=smooth_(p);else if(foot.x>0.)x=(one(p+foot*vec2(-.25,-.25))+one(p+foot*vec2(.25,-.25))+one(p+foot*vec2(-.25,.25))+one(p+foot*vec2(.25,.25)))*.25;else x=one(p);}"
            + "if(count>.5&&x.a>0.){vec3 r=x.rgb/x.a;for(int i=0;i<" + STEPS + ";i++){if(float(i)<count)r=clamp(c[i]*r+d[i],0.,1.);}x.rgb=r*x.a;}"
            + "float a=alpha;vec2 e=clamp(min(v,1.-v)*len+.5,0.,1.);a*=e.x*e.y;vec2 z=clamp(min(at-clip.xy,clip.zw-at)+.5,0.,1.);a*=z.x*z.y;if(shaped>.5){vec2 q=(at-stencil.xy)/stencil.zw;a*=(q.x<0.||q.y<0.||q.x>1.||q.y>1.)?0.:texture2D(k,q).a;}gl_FragColor=x*a;}";
    }
    private static final class Program {
        final int id; private final java.util.HashMap<String, Integer> at = new java.util.HashMap<>();
        Program(boolean video) throws IOException { id = GLES20.glCreateProgram(); for (int kind : new int[] { GLES20.GL_VERTEX_SHADER, GLES20.GL_FRAGMENT_SHADER }) { int s = GLES20.glCreateShader(kind); GLES20.glShaderSource(s, kind == GLES20.GL_VERTEX_SHADER ? VERTEX : fragment(video)); GLES20.glCompileShader(s); int[] ok = new int[1]; GLES20.glGetShaderiv(s, GLES20.GL_COMPILE_STATUS, ok, 0); if (ok[0] == 0) throw new IOException("Shader: " + GLES20.glGetShaderInfoLog(s)); GLES20.glAttachShader(id, s); } GLES20.glBindAttribLocation(id, 0, "p"); GLES20.glLinkProgram(id); int[] ok = new int[1]; GLES20.glGetProgramiv(id, GLES20.GL_LINK_STATUS, ok, 0); if (ok[0] == 0) throw new IOException("Shader: " + GLES20.glGetProgramInfoLog(id)); }
        int get(String name) { Integer i = at.get(name); if (i == null) { i = GLES20.glGetUniformLocation(id, name); at.put(name, i); } return i; }
    }
    private final Program flat, video; private final float[][] colours, shifts; private final int most;
    private static final float[] ALL = { 0, 0, 1, 1 }, SAME = { 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1 };

    Painter(JSONArray steps) throws IOException, JSONException {
        flat = new Program(false); video = new Program(true); FloatBuffer b = ByteBuffer.allocateDirect(32).order(ByteOrder.nativeOrder()).asFloatBuffer(); b.put(new float[] { 0, 0, 1, 0, 0, 1, 1, 1 }).position(0); int[] v = new int[1]; GLES20.glGenBuffers(1, v, 0); GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER, v[0]); GLES20.glBufferData(GLES20.GL_ARRAY_BUFFER, 32, b, GLES20.GL_STATIC_DRAW); GLES20.glEnableVertexAttribArray(0); GLES20.glVertexAttribPointer(0, 2, GLES20.GL_FLOAT, false, 0, 0);
        GLES20.glDisable(GLES20.GL_DEPTH_TEST); GLES20.glDisable(GLES20.GL_CULL_FACE); GLES20.glBlendFunc(GLES20.GL_ONE, GLES20.GL_ONE_MINUS_SRC_ALPHA); colours = new float[steps.length()][]; shifts = new float[steps.length()][];
        for (int i = 0; i < steps.length(); i++) { JSONArray all = steps.getJSONArray(i); int n = all.length(); if (n > STEPS) throw new IOException("Filters"); colours[i] = new float[n * 9]; shifts[i] = new float[n]; for (int k = 0; k < n; k++) { JSONArray s = all.getJSONArray(k); for (int r = 0; r < 3; r++) for (int c = 0; c < 3; c++) colours[i][k * 9 + c * 3 + r] = (float) s.getDouble(r * 3 + c); shifts[i][k] = (float) s.getDouble(9); } }
        int[] m = new int[1]; GLES20.glGetIntegerv(GLES20.GL_MAX_TEXTURE_SIZE, m, 0); most = m[0];
    }
    int most() { return most; }

    private static int texture() { int[] t = new int[1]; GLES20.glGenTextures(1, t, 0); GLES20.glBindTexture(GLES20.GL_TEXTURE_2D, t[0]); for (int[] p : new int[][] { { GLES20.GL_TEXTURE_MIN_FILTER, GLES20.GL_LINEAR }, { GLES20.GL_TEXTURE_MAG_FILTER, GLES20.GL_LINEAR }, { GLES20.GL_TEXTURE_WRAP_S, GLES20.GL_CLAMP_TO_EDGE }, { GLES20.GL_TEXTURE_WRAP_T, GLES20.GL_CLAMP_TO_EDGE } }) GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D, p[0], p[1]); return t[0]; }
    /** A picture to draw on. */
    static Tex target(int w, int h) throws IOException { Tex t = new Tex(); t.w = w; t.h = h; t.id = texture(); GLES20.glTexImage2D(GLES20.GL_TEXTURE_2D, 0, GLES20.GL_RGBA, w, h, 0, GLES20.GL_RGBA, GLES20.GL_UNSIGNED_BYTE, null); int[] f = new int[1]; GLES20.glGenFramebuffers(1, f, 0); t.frame = f[0]; GLES20.glBindFramebuffer(GLES20.GL_FRAMEBUFFER, t.frame); GLES20.glFramebufferTexture2D(GLES20.GL_FRAMEBUFFER, GLES20.GL_COLOR_ATTACHMENT0, GLES20.GL_TEXTURE_2D, t.id, 0); if (GLES20.glCheckFramebufferStatus(GLES20.GL_FRAMEBUFFER) != GLES20.GL_FRAMEBUFFER_COMPLETE) throw new IOException("No room on the graphics chip"); return t; }
    static Tex pixels(ByteBuffer rgba, int w, int h) { Tex t = new Tex(); t.w = w; t.h = h; t.straight = true; t.id = texture(); GLES20.glPixelStorei(GLES20.GL_UNPACK_ALIGNMENT, 1); GLES20.glTexImage2D(GLES20.GL_TEXTURE_2D, 0, GLES20.GL_RGBA, w, h, 0, GLES20.GL_RGBA, GLES20.GL_UNSIGNED_BYTE, rgba); return t; }
    static Tex bitmap(android.graphics.Bitmap b) { Tex t = new Tex(); t.w = b.getWidth(); t.h = b.getHeight(); t.id = texture(); android.opengl.GLUtils.texImage2D(GLES20.GL_TEXTURE_2D, 0, b, 0); return t; }
    static void drop(Tex t) { GLES20.glDeleteTextures(1, new int[] { t.id }, 0); if (t.frame != 0) GLES20.glDeleteFramebuffers(1, new int[] { t.frame }, 0); }

    /** to null: the surface of the encoder, which counts from below. */
    void on(Tex to, int w, int h, boolean clear) { GLES20.glBindFramebuffer(GLES20.GL_FRAMEBUFFER, to == null ? 0 : to.frame); GLES20.glViewport(0, 0, w, h); wide = w; high = h; up = to == null ? -1 : 1; if (clear) { GLES20.glClearColor(0, 0, 0, to == null || w > 64 ? 1 : 0); GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT); } }
    private int wide, high, up;

    /** One picture in one place. m: where its corners go; clip and the stencil may be null. */
    void put(Tex from, Reader film, int filmW, int filmH, float[] m, float[] uv, float alpha, int colour, float[] clip, Tex stencil, float[] stencilAt, float[] rgb, boolean soft, boolean over) {
        Program p = film != null ? video : flat; GLES20.glUseProgram(p.id); if (over) GLES20.glEnable(GLES20.GL_BLEND); else GLES20.glDisable(GLES20.GL_BLEND);
        float lx = (float) Math.hypot(m[0], m[1]), ly = (float) Math.hypot(m[2], m[3]); if (uv == null) uv = ALL; int w = film != null ? filmW : from != null ? from.w : 1, h = film != null ? filmH : from != null ? from.h : 1;
        GLES20.glUniform4f(p.get("m"), m[0], m[1], m[2], m[3]); GLES20.glUniform2f(p.get("o"), m[4], m[5]); GLES20.glUniform2f(p.get("size"), wide, high); GLES20.glUniform1f(p.get("up"), up); GLES20.glUniform2f(p.get("len"), over ? lx : 1e6f, over ? ly : 1e6f); GLES20.glUniform1f(p.get("alpha"), alpha);
        float sx = Math.abs(uv[2] - uv[0]), sy = Math.abs(uv[3] - uv[1]); boolean small = !soft && rgb == null && sx * w > lx * 1.3f; GLES20.glUniform2f(p.get("foot"), small ? sx / Math.max(1, lx) : 0, small ? sy / Math.max(1, ly) : 0);
        if (clip != null) GLES20.glUniform4f(p.get("clip"), clip[0], clip[1], clip[2], clip[3]); else GLES20.glUniform4f(p.get("clip"), -1e5f, -1e5f, 1e5f, 1e5f);
        int n = colour > 0 ? shifts[colour].length : 0; GLES20.glUniform1f(p.get("count"), n); if (n > 0) { GLES20.glUniformMatrix3fv(p.get("c[0]"), n, false, colours[colour], 0); GLES20.glUniform1fv(p.get("d[0]"), n, shifts[colour], 0); }
        GLES20.glUniform1f(p.get("shaped"), stencil == null ? 0 : 1); GLES20.glUniform1i(p.get("k"), 1); if (stencil != null) { GLES20.glActiveTexture(GLES20.GL_TEXTURE1); GLES20.glBindTexture(GLES20.GL_TEXTURE_2D, stencil.id); GLES20.glUniform4f(p.get("stencil"), stencilAt[0], stencilAt[1], stencilAt[2], stencilAt[3]); }
        GLES20.glUniform1f(p.get("flat_"), rgb == null ? 0 : 1); if (rgb != null) GLES20.glUniform4f(p.get("rgb"), rgb[0], rgb[1], rgb[2], rgb[3]); GLES20.glUniform1f(p.get("soft"), soft ? 1 : 0); GLES20.glUniform2f(p.get("dots"), w, h); GLES20.glActiveTexture(GLES20.GL_TEXTURE0); GLES20.glUniform1i(p.get("t"), 0);
        if (film != null) { GLES20.glBindTexture(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, film.texture); float[] st = new float[16]; android.opengl.Matrix.multiplyMM(st, 0, film.matrix, 0, turned(film.turn), 0); GLES20.glUniformMatrix4fv(p.get("st"), 1, false, st, 0); GLES20.glUniform1f(p.get("straight"), 0); }
        else { GLES20.glBindTexture(GLES20.GL_TEXTURE_2D, from == null ? 0 : from.id); GLES20.glUniform1f(p.get("straight"), from != null && from.straight ? 1 : 0); }
        GLES20.glUniform4f(p.get("uv"), uv[0], uv[1], uv[2], uv[3]); GLES20.glDrawArrays(GLES20.GL_TRIANGLE_STRIP, 0, 4);
    }
    /** From a place on the picture as it is seen (from above) to one in the video as it is stored (Android counts from below). */
    static float[] turned(int turn) {
        float[] r = SAME.clone(); r[0] = r[5] = 0; // columns first: s = r0 u + r4 v + r12, t = r1 u + r5 v + r13
        switch (turn) { case 90: r[4] = 1; r[1] = 1; break; case 180: r[0] = -1; r[12] = 1; r[5] = 1; break; case 270: r[4] = -1; r[12] = 1; r[1] = -1; r[13] = 1; break; default: r[0] = 1; r[5] = -1; r[13] = 1; } return r;
    }
    void same(Tex from, Tex to, int w, int h, int colour) { on(to, w, h, false); put(from, null, 0, 0, new float[] { w, 0, 0, h, 0, 0 }, null, 1, colour, null, null, null, null, false, false); }
}
