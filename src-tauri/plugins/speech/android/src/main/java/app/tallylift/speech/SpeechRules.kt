package app.tallylift.speech

import android.speech.SpeechRecognizer

/** Every way dictation can fail, as the code the web layer maps to its text. Never a sentence. */
enum class SpeechError(val code: String) {
    /** The person said no to the microphone. */
    PermissionDenied("ERR_PERMISSION_DENIED"),
    /** Nothing was heard, or nothing understood. */
    NoSpeech("ERR_NO_SPEECH"),
    /** The recogniser needs the network and there is none. */
    Network("ERR_NETWORK"),
    /** The phone has no speech recogniser, or not for this language. */
    Unavailable("ERR_UNAVAILABLE"),
    /** Another dictation is running. */
    Busy("ERR_BUSY"),
    /** The microphone failed. */
    Audio("ERR_AUDIO"),
    /** The web layer called cancel. */
    Cancelled("ERR_CANCELLED"),
    Unknown("ERR_UNKNOWN"),
}

/** Pure rules, no Android objects, so a unit test can run them. */
object SpeechRules {
    /** Android's `SpeechRecognizer.ERROR_*` number to our error. */
    fun errorFor(androidError: Int): SpeechError = when (androidError) {
        SpeechRecognizer.ERROR_NO_MATCH, SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> SpeechError.NoSpeech
        SpeechRecognizer.ERROR_NETWORK, SpeechRecognizer.ERROR_NETWORK_TIMEOUT, SpeechRecognizer.ERROR_SERVER ->
            SpeechError.Network
        SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> SpeechError.PermissionDenied
        SpeechRecognizer.ERROR_RECOGNIZER_BUSY -> SpeechError.Busy
        SpeechRecognizer.ERROR_AUDIO -> SpeechError.Audio
        // 10 (too many requests), 11 (server disconnected), 12 and 13 (language not supported / unavailable).
        10, 11, 12, 13 -> SpeechError.Unavailable
        else -> SpeechError.Unknown
    }

    /** The best guess of the recogniser's candidates, trimmed; null when there is none. */
    fun bestPhrase(candidates: List<String>?): String? =
        candidates?.firstOrNull { it.isNotBlank() }?.trim()
}
