package app.eksena.studio;

import java.util.Calendar;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** What Jarvis says in a spoken talk: what the phone itself knows at once, and else what the AI of the site answers. Pure, apart from the clock that is given. */
final class Talk {
    private Talk() { }
    /** say: what is spoken; act: a screen or a deed for the app afterwards ("" for none); what: its words. */
    static final class Say { final String say, act, what; Say(String say, String act, String what) { this.say = say; this.act = act; this.what = what; } }
    private static final int ANY = Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE;
    private static Pattern p(String s) { return Pattern.compile("(?<!\\p{L})(?:" + s + ")(?!\\p{L})", ANY); }
    private static final Pattern MAKE = Pattern.compile("^(?:jarvis[, ]+)?(?:pwede bang |puwede bang |please )?(?:gumawa|gawa|igawa|gawan|make|create)(?: ka| mo| ako| mo ako| me)?(?: na)?(?: ng| nang)?(?: isang| a| an)?(?: \\p{L}+)? ?(?:video|kuwento|kwento|story)(?: po)?(?: tungkol sa| tungkol kay| about| ng| na)?\\s+(.{3,})$", ANY);
    private static final Pattern OPEN = p("buksan|bukas|punta|pumunta|ipakita|open|go to|show"), TIME = p("anong oras|oras na|what time"), DATE = p("anong petsa|anong araw|petsa ngayon|what day|what date|date today"), HI = Pattern.compile("^(?:hi|hello|hey|hoy|kumusta|kamusta|musta|magandang (?:umaga|tanghali|hapon|gabi|araw)|good (?:morning|afternoon|evening))[ ,!.]*(?:jarvis|ka|po|kayo|ka na)?[ ?!.]*$", ANY), BYE = Pattern.compile("^(?:salamat|thank you|thanks|sige na|tama na|okay na|ok na|paalam|bye|goodbye|tumigil|tigil|stop|matulog ka na)[ ,!.]*(?:jarvis|po|na|ha|muna)?[ !.]*$", ANY), NAME = Pattern.compile("^(?:ako si|ako po si|tawagin mo akong|tawagin mo ako na|ang pangalan ko ay|my name is|call me|i am|i'm)\\s+(\\p{L}[\\p{L} .'-]{0,24}?)[ .!]*$", ANY), WHO = p("sino ka|ano ka|who are you|pangalan mo|your name"), ME = p("sino ako|pangalan ko|my name"), HELP = p("ano(?:ng)? (?:ang )?(?:kaya|magagawa|nagagawa) (?:mo|mong gawin|nyo|ninyo)|what can you do");
    private static final String[][] PLACES = { { "teach", "instructions?|mga utos|mga turo" }, { "live", "live editor|live" }, { "nodes", "nodes?|node" }, { "office", "mga bot|bot office|opisina|office|bots" }, { "photo", "photo editor|photo|larawan|litrato" }, { "editor", "editor" }, { "characters", "mga tauhan|tauhan|characters?" }, { "projects", "mga project|projects?|proyekto" }, { "record", "recorder|record|camera|kamera" }, { "voice", "text to speech|boses ng phone" }, { "calendar", "kalendaryo|calendar|schedule" }, { "youtube", "youtube|views" }, { "inbox", "inbox|mga comment|comments" }, { "profile", "profile|account ko" }, { "security", "security|seguridad" }, { "settings", "settings?|mga ayos" }, { "setup", "setup" }, { "control", "control" }, { "night", "24 7|24/7|bente kuwatro" }, { "chat", "ai chat|chat" }, { "videos", "mga video|videos|gallery" } };

    /** What needs no AI, or null. name: how the person wants to be called. */
    static Say local(String heard, String name, boolean english, Calendar now) {
        String t = heard.trim().replaceAll("\\s+", " "); String bare = t.replaceAll("^(?i)(hey |hoy )?jarvis[, ]+(?=\\S)", ""); String you = name.isEmpty() ? "" : ", " + name; Matcher m = MAKE.matcher(bare);
        if (m.matches()) { String what = m.group(1).replaceAll("[.!? ]+$", ""); return new Say(english ? "All right. I will make a video about " + what + "." : "Sige. Gagawa ako ng video tungkol sa " + what + ".", "make", what); }
        m = NAME.matcher(bare); if (m.matches() && !p("gutom|pagod|masaya|malungkot|fine|ok|okay|tired|hungry|here|ready").matcher(m.group(1)).find()) { String n = m.group(1).trim(); n = n.substring(0, 1).toUpperCase(Locale.ROOT) + n.substring(1); return new Say(english ? "Nice to meet you, " + n + ". I will remember that." : "Ikinagagalak kitang makilala, " + n + ". Tatandaan ko iyan.", "name", n); }
        if (HI.matcher(bare).matches() || bare.equalsIgnoreCase("jarvis")) { int h = now.get(Calendar.HOUR_OF_DAY); String hello = english ? h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening" : h < 11 ? "Magandang umaga" : h < 13 ? "Magandang tanghali" : h < 18 ? "Magandang hapon" : "Magandang gabi"; return new Say(hello + you + (english ? "! I am fine and ready. How are you, and what shall we make today?" : "! Mabuti naman ako at handa na. Ikaw, kumusta? Ano ang gagawin natin ngayon?"), "", ""); }
        if (BYE.matcher(bare).matches()) return new Say(english ? "You are welcome" + you + ". I am here when you need me." : "Walang anuman" + you + ". Nandito lang ako kapag kailangan mo.", "end", "");
        if (ME.matcher(bare).find() && bare.length() < 40) return new Say(name.isEmpty() ? english ? "You have not told me yet. Say, call me, and then your name." : "Hindi mo pa nasasabi. Sabihin mo lang: tawagin mo akong, tapos ang pangalan mo." : english ? "You are " + name + "." : "Ikaw si " + name + ".", "", "");
        if (WHO.matcher(bare).find() && bare.length() < 40) return new Say(english ? "I am Jarvis, the assistant in Eksena. I am an AI, not a person, but you can talk to me like to a friend. I help you make videos." : "Ako si Jarvis, ang katulong mo rito sa Eksena. AI ako, hindi tao, pero puwede mo akong kausapin na parang kaibigan. Tutulungan kitang gumawa ng mga video.", "", "");
        if (HELP.matcher(bare).find()) return new Say(english ? "I can open every part of the app, make a video from your idea, and answer your questions. Try: make a video about a lost child in the market." : "Kaya kong buksan ang lahat ng bahagi ng app, gumawa ng video mula sa ideya mo, at sumagot sa mga tanong mo. Subukan mo: gumawa ka ng video tungkol sa batang naligaw sa palengke.", "", "");
        if (TIME.matcher(bare).find() && bare.length() < 45) { int h = now.get(Calendar.HOUR), n = now.get(Calendar.MINUTE); String c = (h == 0 ? 12 : h) + ":" + (n < 10 ? "0" : "") + n; return new Say(english ? "It is " + c + (now.get(Calendar.AM_PM) == Calendar.AM ? " in the morning." : " in the afternoon or evening.").replace(" in the afternoon or evening.", now.get(Calendar.HOUR_OF_DAY) < 18 ? " in the afternoon." : " in the evening.") : "Alas " + c + " na ng " + (now.get(Calendar.HOUR_OF_DAY) < 11 ? "umaga" : now.get(Calendar.HOUR_OF_DAY) < 13 ? "tanghali" : now.get(Calendar.HOUR_OF_DAY) < 18 ? "hapon" : "gabi") + ".", "", ""); }
        if (DATE.matcher(bare).find() && bare.length() < 45) { String[] d = english ? new String[] { "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday" } : new String[] { "Linggo", "Lunes", "Martes", "Miyerkules", "Huwebes", "Biyernes", "Sabado" }, o = english ? new String[] { "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December" } : new String[] { "Enero", "Pebrero", "Marso", "Abril", "Mayo", "Hunyo", "Hulyo", "Agosto", "Setyembre", "Oktubre", "Nobyembre", "Disyembre" }; return new Say((english ? "Today is " : "Ngayon ay ") + d[now.get(Calendar.DAY_OF_WEEK) - 1] + (english ? ", " : ", ika-") + (english ? o[now.get(Calendar.MONTH)] + " " + now.get(Calendar.DAY_OF_MONTH) : now.get(Calendar.DAY_OF_MONTH) + " ng " + o[now.get(Calendar.MONTH)]) + ".", "", ""); }
        if (OPEN.matcher(bare).find() && bare.length() < 50 && !bare.contains("?")) for (String[] q : PLACES) if (p(q[1]).matcher(bare).find()) return new Say((english ? "Opening " : "Bubuksan ko ang ") + nameOf(q[0], english) + ".", q[0], "");
        return null;
    }
    static String nameOf(String id, boolean english) { if (id.equals("videos")) return english ? "your videos" : "mga video mo"; for (String[] t : Shell.TOOLS) if (t[0].equals(id)) return english ? t[3] : t[2].startsWith("Mga ") ? "mga " + t[2].substring(4) : t[2]; return id; }

    /** For the AI of the site: what it may know of this phone, and the newest turns. turns: pairs of who ("me" or "ai") and words. */
    static JSONObject body(java.util.List<String[]> turns, String name, String here, String teach) {
        try { JSONArray out = new JSONArray(); for (int i = Math.max(0, turns.size() - 12); i < turns.size(); i++) { String w = turns.get(i)[1]; out.put(new JSONObject().put("role", turns.get(i)[0].equals("me") ? "user" : "assistant").put("text", w.length() > 1500 ? w.substring(0, 1500) : w)); } while (out.length() > 1 && !"user".equals(out.getJSONObject(0).getString("role"))) out.remove(0);
            return new JSONObject().put("jarvis", "This is a spoken talk in the Android app: the answer is read aloud, so write numbers and signs as words, react first to what the person feels or means, and you may ask one short question back." + (name.isEmpty() ? "" : " The person is called " + name + ".") + " " + here).put("turns", out).put("teach", teach); } catch (JSONException e) { throw new IllegalStateException(e); }
    }
    /** What the site lets Jarvis do, as the screens of the app. */
    static String act(String site) { return site.equals("box") ? "night" : java.util.Arrays.asList("none", "start", "stop", "fix", "result", "node", "").contains(site) ? "" : site; }
    /** Words for the voice: no signs, links or pictures. */
    static String spoken(String t) { return t.replaceAll("https?://\\S+", "").replaceAll("[*_#`~|<>\\[\\]{}]", " ").replaceAll("[\\x{1F000}-\\x{1FAFF}\\x{2600}-\\x{27BF}\\x{FE0F}]", "").replaceAll("\\s+", " ").trim(); }
    /** Without internet. */
    static String offline(boolean english) { return english ? "I have no internet now, so I cannot think about that one. I can still open any screen, tell the time, and help you record or edit." : "Wala akong internet ngayon, kaya hindi ko masagot iyan. Kaya ko pa ring magbukas ng kahit anong screen, magsabi ng oras, at tulungan kang mag-record o mag-edit."; }
}
