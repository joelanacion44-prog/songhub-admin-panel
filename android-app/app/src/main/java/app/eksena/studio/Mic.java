package app.eksena.studio;

import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import java.util.ArrayList;

/** Turns what is said into words with the speech service of the phone. It listens only between start and the end of a sentence, never by itself. Used from the thread of the screen. */
class Mic {
    interface Heard { void part(String words); void all(String words); void wrong(boolean silence, String why); void loud(float level); }
    private final Context context; private SpeechRecognizer ear; private Heard to; private String last = "";
    Mic(Context c) { context = c; }
    boolean there() { return SpeechRecognizer.isRecognitionAvailable(context); }
    private static String first(Bundle b) { ArrayList<String> l = b == null ? null : b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION); return l == null || l.isEmpty() || l.get(0) == null ? "" : l.get(0).trim(); }
    void start(boolean english, Heard heard) {
        end(); to = heard; last = ""; ear = SpeechRecognizer.createSpeechRecognizer(context); SpeechRecognizer mine = ear;
        ear.setRecognitionListener(new RecognitionListener() {
            private boolean live() { return to != null && ear == mine; }
            @Override public void onPartialResults(Bundle b) { String w = first(b); if (live() && !w.isEmpty()) { last = w; to.part(w); } }
            @Override public void onResults(Bundle b) { if (!live()) return; String w = first(b); Heard h = to; end(); if (w.isEmpty()) h.wrong(true, ""); else h.all(w); }
            @Override public void onError(int e) { if (!live()) return; Heard h = to; String had = last; end(); if (!had.isEmpty() && (e == SpeechRecognizer.ERROR_NO_MATCH || e == SpeechRecognizer.ERROR_SPEECH_TIMEOUT)) { h.all(had); return; } h.wrong(e == SpeechRecognizer.ERROR_NO_MATCH || e == SpeechRecognizer.ERROR_SPEECH_TIMEOUT || e == SpeechRecognizer.ERROR_CLIENT, e == SpeechRecognizer.ERROR_NETWORK || e == SpeechRecognizer.ERROR_NETWORK_TIMEOUT || e == SpeechRecognizer.ERROR_SERVER ? "net" : e == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS ? "may" : e == 12 || e == 13 ? "language" : "busy"); }
            @Override public void onRmsChanged(float db) { if (live()) to.loud((db + 2) / 12); }
            @Override public void onReadyForSpeech(Bundle b) { } @Override public void onBeginningOfSpeech() { } @Override public void onBufferReceived(byte[] b) { } @Override public void onEndOfSpeech() { if (live()) to.loud(0); } @Override public void onEvent(int t, Bundle b) { }
        });
        String tongue = english ? "en-PH" : "fil-PH"; ear.startListening(new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM).putExtra(RecognizerIntent.EXTRA_LANGUAGE, tongue).putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, tongue).putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true).putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1).putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, context.getPackageName()).putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 1400L));
    }
    void end() { to = null; if (ear != null) { SpeechRecognizer e = ear; ear = null; try { e.cancel(); e.destroy(); } catch (RuntimeException x) { /* the service has gone */ } } }
}
