package app.tallylift.updateinstall

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class SessionOutcomeTest {
    private class FakeScheduler : Scheduler {
        val pending = mutableListOf<Runnable>()
        var cancelled = 0

        override fun postDelayed(task: Runnable, delayMs: Long) {
            pending.add(task)
        }

        override fun cancel(task: Runnable) {
            cancelled++
            pending.remove(task)
        }

        fun fire() = pending.toList().forEach { it.run() }
    }

    private val scheduler = FakeScheduler()
    private val ends = mutableListOf<UpdateError?>()
    private var abandoned = 0
    private val outcome = SessionOutcome(scheduler, 1000, { abandoned++ }, { ends.add(it) })

    @Test
    fun theTimeoutAbandonsTheSessionAndEndsItOnce() {
        outcome.arm()
        scheduler.fire()
        scheduler.fire()
        assertEquals(listOf<UpdateError?>(UpdateError.InstallFailed), ends)
        assertEquals(1, abandoned)
        assertTrue(outcome.finished)
    }

    @Test
    fun anAnswerCancelsTheTimeout() {
        outcome.arm()
        outcome.end(null)
        assertTrue(scheduler.pending.isEmpty())
        scheduler.fire()
        assertEquals(listOf<UpdateError?>(null), ends)
        assertEquals(0, abandoned)
    }

    @Test
    fun anAnswerBeforeTheClockStartsLeavesNoTimeout() {
        outcome.end(UpdateError.InstallFailed)
        outcome.arm()
        assertTrue(scheduler.pending.isEmpty())
        assertEquals(1, ends.size)
    }

    @Test
    fun theFirstEndingWins() {
        outcome.end(UpdateError.InstallCancelled)
        outcome.end(null)
        outcome.confirmationFailed()
        assertEquals(listOf<UpdateError?>(UpdateError.InstallCancelled), ends)
        assertEquals(0, abandoned)
    }

    @Test
    fun aConfirmationThatCannotBeShownEndsTheSessionAtOnce() {
        outcome.arm()
        outcome.confirmationFailed()
        assertEquals(listOf<UpdateError?>(UpdateError.InstallFailed), ends)
        assertEquals(1, abandoned)
        assertTrue(scheduler.pending.isEmpty())
        assertFalse(scheduler.cancelled == 0)
    }
}
