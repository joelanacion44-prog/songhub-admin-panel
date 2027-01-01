package app.eksena.studio;

import java.text.Normalizer;
import java.util.LinkedHashSet;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** What the chat can give without internet: ready stories that were written by people, and patterns for ideas, first lines, posts and plans. It is no AI and never says that it is. */
final class Offline {
    private Offline() { }
    private static final int ANY = Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE;
    private static Pattern p(String s) { return Pattern.compile("(?<![\\p{L}])(?:" + s + ")(?![\\p{L}])", ANY); }
    private static final Pattern HOOK = p("hooks?|unang linya|first lines?"), POST = p("titles?|pamagat|captions?|hashtags?|tags?|seo"), PLAN = p("plano|plan|7 araw|pitong araw|7 days?|isang linggo"), IDEA = p("ideya|ideas?|mungkahi"), SCRIPT = p("script|iskrip|kuwento|kwento|story|stories|isulat|sumulat");

    // words that call it, title, story: each is about half a minute and has an end
    private static final String[][] STORIES = {
        { "palengke|naligaw|nawala|nawawala|nanay|ina|bata|lost|market", "Ang bilin ni Nanay", "Hindi na mahanap ni Ben ang kamay ni Nanay. Puno ng tao ang palengke, at lahat ay nagmamadali. Sumigaw siya, pero nalunod ang boses niya sa ingay. Naalala niya ang bilin: kapag nawala ka, huwag kang umalis sa kinatatayuan mo. Kaya tumayo siya sa tabi ng tindera ng isda, at naghintay. Limang minuto. Sampu. Biglang may yumakap sa likod niya. Si Nanay, umiiyak. \"Buti at hindi ka umalis,\" sabi niya. Mula noon, hindi na nakalimutan ni Ben ang bilin na iyon." },
        { "tatay|ama|text|telepono|ulan|father|dad|phone", "Ang text ni Tatay", "Tumunog ang telepono ni Ana. Text mula kay Tatay: \"Anak, pauwi na ako.\" Inilapag niya ang telepono at nagpatuloy sa laro. Lumipas ang isang oras. Dalawa. Wala pa rin si Tatay. Sa labas, malakas ang ulan. Nang may kumatok, tumakbo siya sa pinto. Basang-basa si Tatay, pero tuyo ang hawak niyang supot. Nasa loob ang paboritong tinapay ni Ana. \"Naubusan sa malapit, kaya naglakad ako sa kabilang bayan,\" sabi nito. Mula noon, sinasagot na ni Ana ang bawat text niya." },
        { "multo|katok|takot|nakakatakot|horror|lolo|gabi|bahay|ghost|scary", "Tatlong katok", "Tatlong katok. Ganoon gabi-gabi, eksaktong alas-dose. Walang tao sa labas tuwing binubuksan ni Lito ang pinto. Sa ikapitong gabi, hindi na siya sumilip. Nagtanong na lang siya. \"Sino ka ba?\" Boses ng matanda ang sumagot. \"Apo, isara mo ang gas.\" Tumakbo siya sa kusina. Bukas nga ang kalan, at puno na ng amoy ang bahay. Isinara niya ito at binuksan ang mga bintana. Kinabukasan, nakita niya ang lumang larawan ni Lolo sa tabi ng pinto. Hindi na muling may kumatok." },
        { "pera|ipon|gastos|sahod|tipid|utang|money|budget|saving|savings", "Pitong araw na listahan", "Saan napupunta ang sahod mo? Subukan ito sa loob ng pitong araw. Una, isulat ang bawat gastos, kahit ang pinakamaliit. Ikalawa, bago bumili, maghintay muna ng isang araw. Ikatlo, itabi ang ipon sa araw mismo ng sahod, hindi ang natira. Ikaapat, magbaon ng tubig at pagkain kapag kaya. Ikalima, tingnan ang mga buwanang bayarin at itigil ang hindi na ginagamit. Pagkatapos ng pitong araw, basahin ang listahan mo. Doon mo makikita kung saan talaga napupunta ang pera mo." },
        { "aral|nag-aaral|exam|pagsusulit|eskuwela|estudyante|lola|school|student|study", "Ang upuan ni Lola", "Bumagsak si Mia sa unang pagsusulit. Itinago niya ang papel sa ilalim ng unan. Nakita iyon ni Lola, pero hindi siya pinagalitan. Naglagay lang ito ng upuan sa tabi ng mesa. Gabi-gabi, sabay silang nagbabasa: si Mia ng aralin, si Lola ng lumang diyaryo. Sa huling pagsusulit, pumasa si Mia. Tumakbo siya pauwi para ipakita ang papel. Doon niya nalaman ang totoo. \"Turuan mo naman ako, apo,\" sabi ni Lola. \"Hindi ako marunong bumasa.\" Kinagabihan, si Mia na ang naglagay ng upuan." },
        { "aso|hayop|alaga|kuya|pusa|dog|pet|animal", "Si Bantay sa gate", "Araw-araw, naghihintay si Bantay sa gate. Alas-singko kung dumating si Kuya mula sa eskuwela. Pero isang araw, alas-sais na, wala pa rin siya. Tumalon si Bantay sa bakod at tumakbo. Sa may tulay, tumahol siya nang tumahol hanggang may lumapit na mga tao. Naroon si Kuya sa ibaba, hindi makatayo dahil sa paa niya. Dinala siya sa ospital, at gumaling siya. Ngayon, alas-singko pa rin naghihintay si Bantay sa gate. Pero si Kuya na ang nagmamadaling umuwi." },
        { "negosyo|tinda|tindahan|benta|pandesal|mabait|kabutihan|business|store|shop", "Tatlong pandesal", "Tatlong araw nang walang bumibili sa tindahan ni Aling Rosa. Sa ikaapat na araw, may batang lumapit. \"Magkano po ang pandesal? Dalawang piso lang ang pera ko.\" Binigyan niya ito ng tatlo. Kinabukasan, bumalik ang bata, kasama ang nanay niya. Kasama ng nanay ang mga kapitbahay. Tinanong nila si Aling Rosa kung bakit siya mabait kahit nalulugi na. Ngumiti siya. \"Minsan din akong batang may dalawang piso.\" Mula noon, hindi na nawalan ng bumibili ang tindahan niya." },
        { "robot|teknolohiya|kaibigan|technology|friend|future", "Ang ilaw ni Tiko", "Ginawa ang robot na si Tiko para maglinis, hindi para makaramdam. Pero gabi-gabi, nakikita niyang umiiyak si Lea sa dilim. Wala iyon sa mga utos niya. Isang gabi, binuksan niya ang ilaw sa dibdib niya at tumabi sa kama. Tumigil ang pag-iyak. Ginawa niya iyon gabi-gabi, hanggang maubos ang baterya niya. Kinaumagahan, hindi na siya gumagalaw. Buong araw siyang inayos ng tatay ni Lea. Nang bumukas ang mga mata niya, may ilaw na sa tabi ng kama. Si Lea ang may hawak. \"Ako naman ngayon,\" sabi niya." },
    };

    /** The subject of an order: "Bigyan mo ako ng 5 ideya ng video tungkol sa pag-iipon" gives "pag-iipon". */
    static String subject(String text) {
        String t = text.replaceAll("\\s+", " ").trim(); Matcher m = Pattern.compile("(?:tungkol (?:sa|kay|ng)|about|para sa (?:video|ideyang ito|script)(?: tungkol sa)?:?)\\s+(.+)$", ANY).matcher(t); String s = m.find() ? m.group(1) : ""; s = s.replaceAll("(?i)^(?:video )?tungkol (?:sa|kay)\\s+", "").replaceAll("(?i)[.!?]\\s*dapat .*$", "").replaceAll("[\\s.!?,:;]+$", ""); return s.length() > 70 ? s.substring(0, 70).replaceAll("\\s+\\S*$", "") : s;
    }
    private static String big(String s) { return s.isEmpty() ? s : s.substring(0, 1).toUpperCase(Locale.ROOT) + s.substring(1); }
    private static JSONObject card(String kind, String title, String text) throws JSONException { return new JSONObject().put("kind", kind).put("title", title).put("text", text); }

    /** A turn of the chat: { who: ai, offline: true, text, cards, next }. */
    static JSONObject answer(String text) {
        try {
            JSONArray cards = new JSONArray(); JSONArray next = new JSONArray(); String about = subject(text); String t = about.isEmpty() ? "paksa mo" : about; String say; boolean none = about.isEmpty();
            if (HOOK.matcher(text).find()) {
                StringBuilder b = new StringBuilder(); String[] lines = { "Huwag mo munang subukan ang " + t + ".", "Isang mali lang, at masasayang ang lahat.", "Walang nagsabi sa akin nito tungkol sa " + t + ".", "Tatlong segundo. Iyon lang ang oras niya.", "Akala ko, madali lang ang " + t + ".", "May itinatago ang taong nasa likod mo.", "Ito ang dahilan kung bakit ako tumigil.", "Hindi na siya bumalik pagkatapos nito.", "Nakita ko ang totoo sa likod ng " + t + ".", "Kung uulitin ko, ito ang una kong gagawin." }; for (String l : lines) b.append(b.length() > 0 ? "\n" : "").append(l);
                cards.put(card("list", "10 hook", b.toString())); say = "Mga handang hook ito. Pumili ng isa at palitan ang mga salita para bumagay sa video mo.";
            } else if (PLAN.matcher(text).find()) { cards.put(card("list", "Plano sa 7 araw", "Lunes: Ipakilala ang " + t + " sa loob ng 30 segundo\nMartes: Ang pinakamadalas na mali\nMiyerkules: Bago at pagkatapos\nHuwebes: Sagutin ang isang tanong ng manonood\nBiyernes: Maikling kuwento na may aral\nSabado: Sa likod ng paggawa ng video\nLinggo: Balikan ang pinakamaraming views at gawan ng Part 2")); say = "Handang plano ito para sa isang linggo. Baguhin mo ayon sa oras mo.";
            } else if (POST.matcher(text).find()) { cards.put(card("post", "Title, caption at hashtags", "Title: " + big(t) + ": ang hindi alam ng marami\n\nCaption: Panoorin hanggang dulo. Ano ang masasabi mo tungkol dito? I-comment mo.\n\n" + tags(about))); say = "Handang pattern ito. Palitan ang title para tumugma sa laman ng video mo.";
            } else if (SCRIPT.matcher(text).find() || (!IDEA.matcher(text).find() && story(text) != null)) { String[] s = story(text); if (s == null) { s = STORIES[Math.floorMod(text.hashCode(), STORIES.length)]; say = "Wala akong handang kuwento tungkol diyan, kaya ito muna ang isa sa mga naka-save."; } else say = "Handang kuwento ito na malapit sa hiningi mo, mga 30 segundo."; cards.put(card("script", s[1], s[2]));
            } else if (IDEA.matcher(text).find()) {
                String[][] ideas = { { "Ang pinakamadalas na mali", "Ipakita ang maling ginagawa ng marami sa " + t + ", tapos ang tamang paraan." }, { "Bago at pagkatapos", "Simulan sa resulta. Balikan kung paano nagsimula, at ipakita ang isang bagay na nagpabago." }, { "Isang araw na hamon", "Subukan ang " + t + " sa loob ng isang araw. Sabihin sa dulo kung uulitin mo." }, { "Tanong ng manonood", "Pumili ng isang tanong tungkol sa " + t + " at sagutin sa loob ng 30 segundo." }, { "Kuwento ng isang tao", "Gumawa ng karakter na may problema sa " + t + ". Ipakita kung ano ang nawala, at kung paano niya ito naayos." } }; for (String[] i : ideas) cards.put(card("idea", i[0], i[1])); say = "Limang pattern ng ideya ito na puwede mong lagyan ng sarili mong detalye.";
            } else { say = "Kailangan ko ng internet para sagutin ito nang maayos."; next.put("Bigyan mo ako ng 5 ideya ng video"); next.put("Bigyan mo ako ng handang script"); next.put("Bigyan mo ako ng 10 hook"); }
            if (none && cards.length() > 0 && !"script".equals(cards.getJSONObject(0).getString("kind"))) say += " Sabihin din ang paksa, gaya ng \"tungkol sa pag-iipon\".";
            return new JSONObject().put("who", "ai").put("offline", true).put("text", say).put("cards", cards).put("next", next);
        } catch (JSONException e) { throw new IllegalStateException(e); }
    }
    private static String[] story(String text) { String[] best = null; int most = 0; for (String[] s : STORIES) { int n = 0; Matcher m = p(s[0]).matcher(text); while (m.find()) n++; if (n > most) { most = n; best = s; } } return best; }
    static String tags(String about) { Set<String> out = new LinkedHashSet<>(); StringBuilder all = new StringBuilder(); for (String w : Normalizer.normalize(about, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT).split("[^a-z0-9]+")) { all.append(w); if (w.length() > 3) out.add("#" + w); } if (all.length() > 3 && all.length() < 26) out.add("#" + all); for (String s : new String[] { "#shorts", "#reels", "#pinoy", "#kuwento" }) out.add(s); return String.join(" ", out); }
}
