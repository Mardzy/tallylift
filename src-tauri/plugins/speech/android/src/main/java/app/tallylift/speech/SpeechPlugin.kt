package app.tallylift.speech

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import app.tauri.PermissionState
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.Permission
import app.tauri.annotation.PermissionCallback
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Channel
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin

@InvokeArg
class StartArgs {
    lateinit var onPartial: Channel
}

/**
 * Dictation for the AI coach: listens for one phrase through Android's own speech recognizer and returns its text. It
 * keeps no audio, stores nothing, logs nothing and has no network code: whatever the recognizer does with the sound
 * (on the phone, or through the phone's speech service) is Android's. Every failure is an `ERR_*` code
 * ([SpeechError]); the rules that map them are in [SpeechRules].
 */
@TauriPlugin(
    permissions = [Permission(strings = [Manifest.permission.RECORD_AUDIO], alias = "microphone")],
)
class SpeechPlugin(private val activity: Activity) : Plugin(activity) {
    /** Touched on the main thread only (the recognizer requires it). */
    private var recognizer: SpeechRecognizer? = null
    private var running: Invoke? = null
    private val handler = Handler(Looper.getMainLooper())
    /** Some phones never call back (service gone, app in the background): this ends the call so the mic is not stuck. */
    private val giveUp = Runnable { finish(SpeechError.Unknown, null) }

    @Command
    fun canDictate(invoke: Invoke) {
        invoke.resolve(JSObject().put("available", SpeechRecognizer.isRecognitionAvailable(activity)))
    }

    @Command
    fun startDictation(invoke: Invoke) {
        if (getPermissionState("microphone") == PermissionState.GRANTED) {
            listen(invoke)
        } else {
            requestPermissionForAlias("microphone", invoke, "afterMicrophonePrompt")
        }
    }

    @PermissionCallback
    fun afterMicrophonePrompt(invoke: Invoke) {
        if (getPermissionState("microphone") == PermissionState.GRANTED) {
            listen(invoke)
        } else {
            invoke.reject(null, SpeechError.PermissionDenied.code)
        }
    }

    @Command
    fun stopDictation(invoke: Invoke) {
        activity.runOnUiThread {
            recognizer?.stopListening()
            // The result should follow at once; if it never does, end the call.
            if (running != null) handler.postDelayed(giveUp, STOP_WAIT_MS)
            invoke.resolve()
        }
    }

    @Command
    fun cancelDictation(invoke: Invoke) {
        activity.runOnUiThread {
            // `cancel` raises no callback, so the waiting call is answered here.
            finish(SpeechError.Cancelled, null)
            invoke.resolve()
        }
    }

    private fun listen(invoke: Invoke) {
        val args = try {
            invoke.parseArgs(StartArgs::class.java)
        } catch (_: Exception) {
            return invoke.reject(null, SpeechError.Unknown.code)
        }
        activity.runOnUiThread {
            if (running != null) return@runOnUiThread invoke.reject(null, SpeechError.Busy.code)
            if (!SpeechRecognizer.isRecognitionAvailable(activity)) {
                return@runOnUiThread invoke.reject(null, SpeechError.Unavailable.code)
            }
            running = invoke
            val created = SpeechRecognizer.createSpeechRecognizer(activity)
            recognizer = created
            created.setRecognitionListener(listener(created, args.onPartial))
            handler.postDelayed(giveUp, LISTEN_LIMIT_MS)
            val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                .putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                // A hint, not a promise: on the phone when a language pack is installed, otherwise the phone's service.
                .putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true)
                .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
            created.startListening(intent)
        }
    }

    /** Callbacks from a recognizer that is no longer the current one (cancelled, finished) are ignored. */
    private fun listener(owner: SpeechRecognizer, onPartial: Channel) = object : RecognitionListener {
        override fun onPartialResults(partialResults: Bundle?) {
            if (recognizer !== owner) return
            val text = SpeechRules.bestPhrase(partialResults?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION))
            if (text != null) onPartial.send(JSObject().put("text", text))
        }

        override fun onResults(results: Bundle?) {
            if (recognizer !== owner) return
            val text = SpeechRules.bestPhrase(results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION))
            if (text == null) finish(SpeechError.NoSpeech, null) else finish(null, text)
        }

        override fun onError(error: Int) {
            if (recognizer === owner) finish(SpeechRules.errorFor(error), null)
        }

        override fun onReadyForSpeech(params: Bundle?) {}
        override fun onBeginningOfSpeech() {}
        override fun onRmsChanged(rmsdB: Float) {}
        override fun onBufferReceived(buffer: ByteArray?) {}
        override fun onEndOfSpeech() {}
        override fun onEvent(eventType: Int, params: Bundle?) {}
    }

    /** Answers the waiting call once, then releases the recognizer so the next tap starts clean. */
    private fun finish(error: SpeechError?, text: String?) {
        val invoke = running ?: return
        running = null
        handler.removeCallbacks(giveUp)
        recognizer?.destroy()
        recognizer = null
        if (error != null) invoke.reject(null, error.code) else invoke.resolve(JSObject().put("text", text))
    }

    /** The app goes to the background: Android silences a background microphone, so stop and answer. */
    override fun onPause() {
        activity.runOnUiThread { finish(SpeechError.Cancelled, null) }
    }

    override fun onDestroy() {
        activity.runOnUiThread { finish(SpeechError.Cancelled, null) }
    }

    private companion object {
        /** One phrase never needs longer. */
        const val LISTEN_LIMIT_MS = 30_000L
        const val STOP_WAIT_MS = 5_000L
    }
}
