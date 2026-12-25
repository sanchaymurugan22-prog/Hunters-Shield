package app.huntersshield.android;

import android.Manifest;
import android.content.Intent;
import android.os.Bundle;
import android.os.SystemClock;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.ArrayList;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * DeviceVoice: the phone's own voice and speech recognition.
 * The browser inside an Android app has neither, so Hunter Guardian would be silent without this.
 * Nothing is recorded or saved: the app only gets the words, how long the pause was and how fast they came.
 */
@CapacitorPlugin(name = "DeviceVoice", permissions = { @Permission(alias = "microphone", strings = { Manifest.permission.RECORD_AUDIO }) })
public class DeviceVoicePlugin extends Plugin {

    private TextToSpeech tts;
    private boolean ttsReady = false;
    private boolean ttsFailed = false;
    private final ArrayList<Runnable> whenReady = new ArrayList<>();
    private final Map<String, PluginCall> speaking = new ConcurrentHashMap<>();
    private SpeechRecognizer recognizer;
    private PluginCall listening;
    private int turn = 0;

    @PluginMethod
    public void info(PluginCall call) {
        JSObject out = new JSObject();
        out.put("listen", SpeechRecognizer.isRecognitionAvailable(getContext()));
        call.resolve(out);
    }

    // ---------- speaking ----------

    @PluginMethod
    public void speak(PluginCall call) {
        getActivity().runOnUiThread(() -> withVoice(() -> say(call)));
    }

    private void withVoice(Runnable next) {
        if (ttsReady || ttsFailed) {
            next.run();
            return;
        }
        whenReady.add(next);
        if (tts != null) return;
        tts = new TextToSpeech(getContext(), (status) ->
            getActivity().runOnUiThread(() -> {
                ttsReady = status == TextToSpeech.SUCCESS;
                ttsFailed = !ttsReady;
                if (ttsReady) tts.setOnUtteranceProgressListener(progress);
                ArrayList<Runnable> waiting = new ArrayList<>(whenReady);
                whenReady.clear();
                for (Runnable r : waiting) r.run();
            })
        );
    }

    private void say(PluginCall call) {
        String text = call.getString("text", "");
        if (ttsFailed || text == null || text.isEmpty()) {
            call.resolve();
            return;
        }
        tts.setLanguage(Locale.forLanguageTag(call.getString("lang", "en-IN")));
        tts.setSpeechRate(0.95f);
        String id = "hs-" + turn++;
        speaking.put(id, call);
        if (tts.speak(text, TextToSpeech.QUEUE_FLUSH, new Bundle(), id) != TextToSpeech.SUCCESS) finished(id);
    }

    private final UtteranceProgressListener progress = new UtteranceProgressListener() {
        @Override
        public void onStart(String id) {}

        @Override
        public void onDone(String id) {
            finished(id);
        }

        @Override
        public void onError(String id) {
            finished(id);
        }

        @Override
        public void onStop(String id, boolean interrupted) {
            finished(id);
        }
    };

    private void finished(String id) {
        PluginCall call = speaking.remove(id);
        if (call != null) call.resolve();
    }

    @PluginMethod
    public void stopSpeaking(PluginCall call) {
        if (tts != null) tts.stop();
        for (String id : speaking.keySet()) finished(id);
        call.resolve();
    }

    // ---------- listening ----------

    @PluginMethod
    public void listen(PluginCall call) {
        if (getPermissionState("microphone") != PermissionState.GRANTED) {
            requestPermissionForAlias("microphone", call, "onMicrophone");
            return;
        }
        getActivity().runOnUiThread(() -> hear(call));
    }

    @PermissionCallback
    private void onMicrophone(PluginCall call) {
        if (getPermissionState("microphone") != PermissionState.GRANTED) {
            nothing(call);
            return;
        }
        getActivity().runOnUiThread(() -> hear(call));
    }

    private void nothing(PluginCall call) {
        JSObject out = new JSObject();
        out.put("text", "");
        call.resolve(out);
    }

    /** Ends the current listening. Only one can run at a time. */
    private void stopHearing() {
        if (recognizer != null) {
            recognizer.destroy();
            recognizer = null;
        }
        if (listening != null) {
            nothing(listening);
            listening = null;
        }
    }

    private void hear(PluginCall call) {
        stopHearing();
        if (!SpeechRecognizer.isRecognitionAvailable(getContext())) {
            nothing(call);
            return;
        }
        listening = call;
        recognizer = SpeechRecognizer.createSpeechRecognizer(getContext());
        final long start = SystemClock.elapsedRealtime();
        final long[] spoke = { 0, 0 };
        recognizer.setRecognitionListener(
            new RecognitionListener() {
                @Override
                public void onBeginningOfSpeech() {
                    if (spoke[0] == 0) spoke[0] = SystemClock.elapsedRealtime();
                }

                @Override
                public void onEndOfSpeech() {
                    spoke[1] = SystemClock.elapsedRealtime();
                }

                @Override
                public void onResults(Bundle results) {
                    if (listening != call) return;
                    ArrayList<String> words = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    String text = words == null || words.isEmpty() ? "" : words.get(0);
                    long end = spoke[1] == 0 ? SystemClock.elapsedRealtime() : spoke[1];
                    JSObject out = new JSObject();
                    out.put("text", text);
                    out.put("pause", spoke[0] == 0 ? 0 : (spoke[0] - start) / 1000.0);
                    out.put("seconds", spoke[0] == 0 ? 0 : (end - spoke[0]) / 1000.0);
                    listening = null;
                    call.resolve(out);
                    stopHearing();
                }

                @Override
                public void onError(int error) {
                    if (listening == call) stopHearing();
                }

                @Override
                public void onReadyForSpeech(Bundle params) {}

                @Override
                public void onRmsChanged(float rms) {}

                @Override
                public void onBufferReceived(byte[] buffer) {}

                @Override
                public void onPartialResults(Bundle partial) {}

                @Override
                public void onEvent(int type, Bundle params) {}
            }
        );
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, call.getString("lang", "en-IN"));
        intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        recognizer.startListening(intent);
    }

    @PluginMethod
    public void stopListening(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            stopHearing();
            call.resolve();
        });
    }

    @Override
    protected void handleOnDestroy() {
        stopHearing();
        if (tts != null) tts.shutdown();
    }
}
