package app.tallylift.speech

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class SpeechRulesTest {
    @Test
    fun nothingHeardIsNoSpeech() {
        assertEquals(SpeechError.NoSpeech, SpeechRules.errorFor(7))
        assertEquals(SpeechError.NoSpeech, SpeechRules.errorFor(6))
    }

    @Test
    fun networkProblemsShareACode() {
        listOf(1, 2, 4).forEach { assertEquals(SpeechError.Network, SpeechRules.errorFor(it)) }
    }

    @Test
    fun permissionBusyAndAudio() {
        assertEquals(SpeechError.PermissionDenied, SpeechRules.errorFor(9))
        assertEquals(SpeechError.Busy, SpeechRules.errorFor(8))
        assertEquals(SpeechError.Unknown, SpeechRules.errorFor(5))
        assertEquals(SpeechError.Audio, SpeechRules.errorFor(3))
    }

    @Test
    fun languageProblemsAreUnavailable() {
        listOf(10, 11, 12, 13).forEach { assertEquals(SpeechError.Unavailable, SpeechRules.errorFor(it)) }
    }

    @Test
    fun anythingElseIsUnknown() {
        assertEquals(SpeechError.Unknown, SpeechRules.errorFor(99))
    }

    @Test
    fun bestPhraseSkipsBlanksAndTrims() {
        assertEquals("80 for 8", SpeechRules.bestPhrase(listOf(" ", " 80 for 8 ", "other")))
        assertNull(SpeechRules.bestPhrase(listOf("", "  ")))
        assertNull(SpeechRules.bestPhrase(null))
    }

    @Test
    fun everyCodeStartsWithErr() {
        SpeechError.values().forEach { assertEquals(true, it.code.startsWith("ERR_")) }
    }
}
