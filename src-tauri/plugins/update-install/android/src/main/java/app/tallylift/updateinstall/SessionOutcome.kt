package app.tallylift.updateinstall

/** Runs a task later and cancels it; the plugin backs this with the main looper, the tests with a fake. */
internal interface Scheduler {
    fun postDelayed(task: Runnable, delayMs: Long)
    fun cancel(task: Runnable)
}

/**
 * How one install session ends, in exactly one way: Android answers, or the timeout abandons the session. Pure, so the
 * rules are unit-tested: the first ending wins, a late or second ending is ignored, the timeout is cancelled by an
 * early ending and never armed after one, and a confirmation that could not be shown ends the session at once.
 */
internal class SessionOutcome(
    private val scheduler: Scheduler,
    private val timeoutMs: Long,
    /** Abandon the Android session (a no-op when it is already over). */
    private val abandon: () -> Unit,
    /** Called once with null for success or the code. */
    private val onEnd: (UpdateError?) -> Unit,
) {
    @Volatile
    var finished = false
        private set

    private val timeout = Runnable {
        if (!finished) {
            abandon()
            end(UpdateError.InstallFailed)
        }
    }

    /** Start the clock after the session is committed. Does nothing if Android already answered. */
    fun arm() {
        if (!finished) scheduler.postDelayed(timeout, timeoutMs)
    }

    /** The confirmation screen could not be started: the session cannot go on. */
    fun confirmationFailed() {
        if (finished) return
        abandon()
        end(UpdateError.InstallFailed)
    }

    fun end(error: UpdateError?) {
        if (finished) return
        finished = true
        scheduler.cancel(timeout)
        onEnd(error)
    }
}
