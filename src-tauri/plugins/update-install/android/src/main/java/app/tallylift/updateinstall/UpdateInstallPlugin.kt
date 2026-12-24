package app.tallylift.updateinstall

import android.app.Activity
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageInstaller
import android.content.pm.PackageManager
import android.content.pm.PackageInfo
import android.net.Uri
import android.content.pm.ApplicationInfo
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.webkit.WebView
import androidx.core.content.ContextCompat
import androidx.core.content.pm.PackageInfoCompat
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Channel
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin
import java.io.File
import java.io.IOException
import java.security.MessageDigest
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean

@InvokeArg
class DownloadArgs {
    lateinit var url: String
    lateinit var version: String
    lateinit var onProgress: Channel
}

/**
 * Downloads TallyLift's own update, checks it, and hands it to Android's PackageInstaller. It installs nothing but
 * [UpdateRules.PACKAGE_NAME], reads no secret, token or training data, and logs nothing. Every failure is an
 * `ERR_*` code. The rules that decide are in [UpdateRules]; this class only gathers the facts they need.
 */
@TauriPlugin
class UpdateInstallPlugin(private val activity: Activity) : Plugin(activity) {
    private class Verified(val file: File, val sha256Hex: String)

    private val context: Context = activity.applicationContext
    private val worker = Executors.newSingleThreadExecutor()
    private val busy = AtomicBoolean(false)
    private val downloader = Downloader()
    private val directory = File(context.cacheDir, "update")

    @Volatile
    private var verified: Verified? = null

    /** Anything left from an earlier run (a finished install, a crash) is deleted on start. */
    override fun load(webView: WebView) {
        worker.execute {
            // Not while a download or install is running: that one owns the folder.
            if (busy.compareAndSet(false, true)) {
                try {
                    clearDirectory()
                    // A session left by a process that died before the user answered.
                    runCatching {
                        val installer = context.packageManager.packageInstaller
                        installer.mySessions.forEach { installer.abandonSession(it.sessionId) }
                    }
                } finally {
                    busy.set(false)
                }
            }
        }
    }

    @Command
    fun canInstallUnknownApps(invoke: Invoke) {
        invoke.resolve(JSObject().put("allowed", canRequestInstalls()))
    }

    @Command
    fun openInstallSettings(invoke: Invoke) {
        try {
            val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${context.packageName}"))
            } else {
                // Before Android 8 "unknown sources" is one setting for all apps.
                Intent(Settings.ACTION_SECURITY_SETTINGS)
            }
            activity.startActivity(intent)
            invoke.resolve()
        } catch (e: Exception) {
            invoke.reject(null, UpdateError.InstallFailed.code)
        }
    }

    @Command
    fun downloadUpdate(invoke: Invoke) {
        val args = try {
            invoke.parseArgs(DownloadArgs::class.java)
        } catch (e: Exception) {
            return reject(invoke, UpdateError.UrlNotAllowed)
        }
        UpdateRules.checkAssetUrl(args.url, args.version)?.let { return reject(invoke, it) }
        if (!busy.compareAndSet(false, true)) return reject(invoke, UpdateError.Busy)
        worker.execute {
            try {
                invoke.resolve(download(args))
            } catch (e: UpdateException) {
                clearDirectory()
                reject(invoke, e.error)
            } catch (e: Exception) {
                clearDirectory()
                reject(invoke, UpdateError.Download)
            } finally {
                busy.set(false)
            }
        }
    }

    @Command
    fun installUpdate(invoke: Invoke) {
        if (!canRequestInstalls()) return reject(invoke, UpdateError.NeedsPermission)
        val ready = verified ?: return reject(invoke, UpdateError.NothingToInstall)
        if (!busy.compareAndSet(false, true)) return reject(invoke, UpdateError.Busy)
        worker.execute {
            try {
                // Check again just before Android sees the file: same facts, and the bytes copied into the install
                // session must hash to the verified value (see commit).
                checkFacts(ready.file)
                commit(ready, invoke)
            } catch (e: UpdateException) {
                finish(invoke, e.error)
            } catch (e: Exception) {
                finish(invoke, UpdateError.InstallFailed)
            }
        }
    }

    private fun download(args: DownloadArgs): JSObject {
        verified = null
        clearDirectory()
        directory.mkdirs()
        val checksum = downloader.text(args.url + CHECKSUM_SUFFIX, MAX_CHECKSUM_BYTES)
        val target = File(directory, UPDATE_FILE)
        var lastSent = 0L
        val result = downloader.file(args.url, target, MAX_APK_BYTES) { received, total ->
            val now = System.currentTimeMillis()
            if (now - lastSent >= PROGRESS_INTERVAL_MS) {
                lastSent = now
                progress(args.onProgress, "downloading", received, total)
            }
        }
        progress(args.onProgress, "verifying", result.bytes, result.bytes)
        UpdateRules.checkHash(result.sha256Hex, checksum)?.let { throw UpdateException(it) }
        val versionCode = checkFacts(target)
        verified = Verified(target, result.sha256Hex)
        progress(args.onProgress, "ready", result.bytes, result.bytes)
        return JSObject().put("version", args.version).put("versionCode", versionCode)
    }

    /** Package name, version code and signing certificates of the file against the installed app. Returns its version code. */
    private fun checkFacts(file: File): Long {
        val packages = context.packageManager
        val archive = archiveInfo(packages, file) ?: throw UpdateException(UpdateError.InvalidApk)
        UpdateRules.checkPackage(archive.packageName, context.packageName)?.let { throw UpdateException(it) }
        val installed = try {
            installedInfo(packages)
        } catch (e: PackageManager.NameNotFoundException) {
            throw UpdateException(UpdateError.PackageMismatch)
        }
        val candidateCode = PackageInfoCompat.getLongVersionCode(archive)
        UpdateRules.checkVersionCode(candidateCode, PackageInfoCompat.getLongVersionCode(installed))?.let {
            throw UpdateException(it)
        }
        val candidateCerts = certificates(archive)
        UpdateRules.checkCertificates(certificates(installed), candidateCerts)?.let { throw UpdateException(it) }
        val debuggable = (context.applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE) != 0
        UpdateRules.checkPinnedSigner(candidateCerts, debuggable)?.let { throw UpdateException(it) }
        return candidateCode
    }

    @Suppress("DEPRECATION")
    private fun archiveInfo(packages: PackageManager, file: File): PackageInfo? {
        val info = packages.getPackageArchiveInfo(file.absolutePath, certificateFlag()) ?: return null
        info.applicationInfo?.let {
            it.sourceDir = file.absolutePath
            it.publicSourceDir = file.absolutePath
        }
        return info
    }

    @Suppress("DEPRECATION")
    private fun installedInfo(packages: PackageManager): PackageInfo =
        packages.getPackageInfo(context.packageName, certificateFlag())

    @Suppress("DEPRECATION")
    private fun certificateFlag(): Int =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) PackageManager.GET_SIGNING_CERTIFICATES
        else PackageManager.GET_SIGNATURES

    /** SHA-256 of each signing certificate, hex. Empty when Android gave none, which the rules refuse. */
    @Suppress("DEPRECATION")
    private fun certificates(info: PackageInfo): Set<String> {
        val signatures = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            info.signingInfo?.apkContentsSigners
        } else {
            info.signatures
        } ?: return emptySet()
        return signatures.map { Downloader.hex(MessageDigest.getInstance("SHA-256").digest(it.toByteArray())) }.toSet()
    }

    private fun canRequestInstalls(): Boolean =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            context.packageManager.canRequestPackageInstalls()
        } else {
            @Suppress("DEPRECATION")
            Settings.Secure.getInt(context.contentResolver, Settings.Secure.INSTALL_NON_MARKET_APPS, 0) == 1
        }

    /** Write the verified file into an install session and commit it. [invoke] is answered when Android reports back. */
    private fun commit(ready: Verified, invoke: Invoke) {
        val installer = context.packageManager.packageInstaller
        val params = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL)
        params.setAppPackageName(UpdateRules.PACKAGE_NAME)
        if (UpdateRules.requestsZeroTap(Build.VERSION.SDK_INT)) {
            // Best effort (#530). Android skips its confirmation only when TallyLift is the installer of record of
            // the installed version, so the first in-app update still asks. When it asks anyway, STATUS_PENDING_USER_ACTION
            // arrives and the existing one-tap flow runs.
            params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED)
        }
        val sessionId = try {
            installer.createSession(params)
        } catch (e: IOException) {
            throw UpdateException(UpdateError.InstallFailed)
        }
        val receiver = StatusReceiver(invoke, installer, sessionId)
        var registered = false
        try {
            ContextCompat.registerReceiver(context, receiver, IntentFilter(STATUS_ACTION), ContextCompat.RECEIVER_NOT_EXPORTED)
            registered = true
            installer.openSession(sessionId).use { session ->
                val digest = MessageDigest.getInstance("SHA-256")
                ready.file.inputStream().use { input ->
                    session.openWrite("base.apk", 0, ready.file.length()).use { output ->
                        val buffer = ByteArray(COPY_BYTES)
                        while (true) {
                            val read = input.read(buffer)
                            if (read < 0) break
                            digest.update(buffer, 0, read)
                            output.write(buffer, 0, read)
                        }
                        session.fsync(output)
                    }
                }
                // The bytes Android will install are the bytes that were verified.
                if (Downloader.hex(digest.digest()) != ready.sha256Hex) throw UpdateException(UpdateError.HashMismatch)
                // PackageInstaller adds the confirmation intent to this one, so it has to be mutable; it is limited to
                // this package, and the receiver is not exported.
                val flags = PendingIntent.FLAG_UPDATE_CURRENT or
                    (if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) PendingIntent.FLAG_MUTABLE else 0)
                val callback = Intent(STATUS_ACTION).setPackage(context.packageName)
                session.commit(PendingIntent.getBroadcast(context, sessionId, callback, flags).intentSender)
            }
            receiver.outcome.arm()
        } catch (e: Exception) {
            if (registered) runCatching { context.unregisterReceiver(receiver) }
            runCatching { installer.abandonSession(sessionId) }
            throw if (e is UpdateException) e else UpdateException(UpdateError.InstallFailed)
        }
    }

    /** Android's answer to the install session: ask the user, or end the session through [SessionOutcome]. */
    private inner class StatusReceiver(
        private val invoke: Invoke,
        private val installer: PackageInstaller,
        private val sessionId: Int,
    ) : BroadcastReceiver() {
        private val handler = Handler(Looper.getMainLooper())
        private val scheduler = object : Scheduler {
            override fun postDelayed(task: Runnable, delayMs: Long) {
                handler.postDelayed(task, delayMs)
            }

            override fun cancel(task: Runnable) {
                handler.removeCallbacks(task)
            }
        }
        val outcome = SessionOutcome(
            scheduler,
            INSTALL_TIMEOUT_MS,
            abandon = { runCatching { installer.abandonSession(sessionId) } },
            onEnd = ::ended,
        )

        override fun onReceive(receiver: Context, intent: Intent) {
            if (intent.getIntExtra(PackageInstaller.EXTRA_SESSION_ID, -1) != sessionId) return
            when (intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)) {
                PackageInstaller.STATUS_PENDING_USER_ACTION -> {
                    val confirm = confirmationIntent(intent)
                    val started = confirm != null && try {
                        // From the activity, so Android treats it as the app in front.
                        activity.startActivity(confirm)
                        true
                    } catch (e: Exception) {
                        false
                    }
                    if (!started) outcome.confirmationFailed()
                }
                PackageInstaller.STATUS_SUCCESS -> outcome.end(null)
                PackageInstaller.STATUS_FAILURE_ABORTED -> outcome.end(UpdateError.InstallCancelled)
                else -> outcome.end(UpdateError.InstallFailed)
            }
        }

        private fun ended(error: UpdateError?) {
            runCatching { context.unregisterReceiver(this) }
            when (error) {
                null -> {
                    clearDirectory()
                    verified = null
                    busy.set(false)
                    invoke.resolve()
                }
                // The user said no: the verified file stays, so Update now can try again without a new download.
                UpdateError.InstallCancelled -> {
                    busy.set(false)
                    reject(invoke, error)
                }
                else -> finish(invoke, error)
            }
        }
    }

    @Suppress("DEPRECATION")
    private fun confirmationIntent(intent: Intent): Intent? =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            intent.getParcelableExtra(Intent.EXTRA_INTENT, Intent::class.java)
        } else {
            intent.getParcelableExtra(Intent.EXTRA_INTENT)
        }

    /** A failed install deletes the file and frees the plugin for the next try. */
    private fun finish(invoke: Invoke, error: UpdateError) {
        clearDirectory()
        verified = null
        busy.set(false)
        reject(invoke, error)
    }

    private fun clearDirectory() {
        directory.listFiles()?.forEach { it.delete() }
    }

    private fun progress(channel: Channel, phase: String, received: Long, total: Long) {
        channel.send(JSObject().put("phase", phase).put("received", received).put("total", total))
    }

    private fun reject(invoke: Invoke, error: UpdateError) = invoke.reject(error.code, error.code)

    private companion object {
        const val STATUS_ACTION = "app.tallylift.updateinstall.STATUS"
        const val CHECKSUM_SUFFIX = ".sha256"
        const val UPDATE_FILE = "update.apk"
        const val MAX_CHECKSUM_BYTES = 1024
        const val MAX_APK_BYTES = 200L * 1024 * 1024
        const val PROGRESS_INTERVAL_MS = 250L
        const val COPY_BYTES = 64 * 1024
        const val INSTALL_TIMEOUT_MS = 10L * 60 * 1000
    }
}
