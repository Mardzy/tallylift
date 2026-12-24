package app.tallylift.updateinstall

import java.net.URI
import java.util.Locale

/** Why an update was refused. The web layer maps each code to its own text; nothing here is a sentence. */
enum class UpdateError(val code: String) {
    UrlNotAllowed("ERR_URL_NOT_ALLOWED"),
    AssetName("ERR_ASSET_NAME"),
    RedirectNotAllowed("ERR_REDIRECT_NOT_ALLOWED"),
    ChecksumMissing("ERR_CHECKSUM_MISSING"),
    PackageMismatch("ERR_PACKAGE_MISMATCH"),
    VersionNotNewer("ERR_VERSION_NOT_NEWER"),
    HashMismatch("ERR_HASH_MISMATCH"),
    CertMismatch("ERR_CERT_MISMATCH"),
    CertUnavailable("ERR_CERT_UNAVAILABLE"),
    InvalidApk("ERR_INVALID_APK"),
    TooLarge("ERR_TOO_LARGE"),
    Download("ERR_DOWNLOAD_FAILED"),
    Offline("ERR_OFFLINE"),
    NeedsPermission("ERR_NEEDS_PERMISSION"),
    NothingToInstall("ERR_NOTHING_TO_INSTALL"),
    Busy("ERR_BUSY"),
    InstallFailed("ERR_INSTALL_FAILED"),
    InstallCancelled("ERR_INSTALL_CANCELLED"),
}

/** Thrown with the code to hand to the web layer. */
class UpdateException(val error: UpdateError) : Exception(error.code)

/**
 * The checks that decide whether a downloaded file may be handed to Android. Pure functions with no Android types,
 * so each has a plain JUnit test; the plugin only gathers the facts (package name, version code, certificates) and
 * asks these rules.
 */
object UpdateRules {
    /** Android 12 (API 31): first release with `setRequireUserAction`, and so with the zero-tap request (#530). */
    const val ZERO_TAP_MIN_SDK = 31

    /**
     * Whether to ask Android to skip its confirmation. Best effort: Android decides (installer of record, a recent
     * target API, the permission), and when it still asks, the plugin shows the confirmation as before.
     */
    fun requestsZeroTap(sdkInt: Int): Boolean = sdkInt >= ZERO_TAP_MIN_SDK

    const val PACKAGE_NAME = "app.tallylift"
    const val RELEASE_PATH_PREFIX = "/Mardzy/tallylift/releases/download/"
    const val RELEASE_HOST = "github.com"
    const val MAX_REDIRECTS = 5

    /**
     * SHA-256 of the release signing certificate (public; see docs/releasing.md). A release build accepts an update
     * only if its certificate is exactly this one, whatever key the installed copy happens to carry. Rotating the key
     * means shipping a build with the new value before releasing with the new key.
     */
    const val PINNED_SIGNER = "d701811e6e4f1976eaa71ec181f9a067b030274e0293d61040355c2606668d49"

    /** GitHub's own hosts: where a release download starts and where it is served from. A redirect to any other host is refused. */
    val REDIRECT_HOSTS = setOf(
        "github.com",
        "objects.githubusercontent.com",
        "release-assets.githubusercontent.com",
        "github-releases.githubusercontent.com",
    )

    private val VERSION = Regex("""\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?""")
    private val HEX_64 = Regex("""[0-9a-fA-F]{64}""")

    fun isVersion(version: String): Boolean = VERSION.matches(version)

    /** The asset name the release workflow publishes. */
    fun assetName(version: String): String = "TallyLift-$version.apk"

    /**
     * The release asset URL must be exactly `https://github.com/Mardzy/tallylift/releases/download/v<version>/TallyLift-<version>.apk`
     * (nothing before the host, no port, no query, no dot segments, no encoded characters). Returns null when it is.
     */
    fun checkAssetUrl(url: String, version: String): UpdateError? {
        if (!isVersion(version)) return UpdateError.AssetName
        val uri = try {
            URI(url)
        } catch (e: Exception) {
            return UpdateError.UrlNotAllowed
        }
        val pinned = uri.scheme == "https" &&
            uri.host == RELEASE_HOST &&
            uri.port == -1 &&
            uri.rawUserInfo == null &&
            uri.rawQuery == null &&
            uri.rawFragment == null &&
            uri.rawPath != null &&
            uri.rawPath.startsWith(RELEASE_PATH_PREFIX) &&
            !uri.rawPath.contains('%') &&
            !uri.rawPath.contains("..")
        if (!pinned) return UpdateError.UrlNotAllowed
        val rest = uri.rawPath.removePrefix(RELEASE_PATH_PREFIX).split('/')
        if (rest.size != 2 || rest[0] != "v$version") return UpdateError.UrlNotAllowed
        if (rest[1] != assetName(version)) return UpdateError.AssetName
        return null
    }

    /**
     * A redirect may only go to https on one of [REDIRECT_HOSTS], with no credentials or port in it. A hop that stays
     * on github.com must stay inside this repository's release downloads.
     */
    fun checkRedirect(location: String): UpdateError? {
        val uri = try {
            URI(location)
        } catch (e: Exception) {
            return UpdateError.RedirectNotAllowed
        }
        val ok = uri.scheme == "https" && uri.host in REDIRECT_HOSTS && uri.port == -1 && uri.rawUserInfo == null
        val path = uri.rawPath ?: ""
        // Same guard as the first URL: no dot segments or escapes that GitHub would resolve to another path.
        val stays = uri.host != RELEASE_HOST ||
            (path.startsWith(RELEASE_PATH_PREFIX) && !path.contains('%') && !path.contains(".."))
        return if (ok && stays) null else UpdateError.RedirectNotAllowed
    }

    /** Only the package this app is. */
    fun checkPackage(archivePackage: String?, installedPackage: String): UpdateError? =
        if (archivePackage == PACKAGE_NAME && installedPackage == PACKAGE_NAME) null else UpdateError.PackageMismatch

    /** Android would refuse a downgrade itself; this says so first, with a code. */
    fun checkVersionCode(candidate: Long, installed: Long): UpdateError? =
        if (candidate > installed) null else UpdateError.VersionNotNewer

    /** The first 64-hex word of a `sha256sum` line (`<hash>  <file>`), lowercase, or null when there is none. */
    fun parseChecksum(text: String): String? {
        val word = text.trim().split(Regex("""\s+""")).firstOrNull() ?: return null
        return if (HEX_64.matches(word)) word.lowercase(Locale.ROOT) else null
    }

    fun checkHash(actualHex: String, expectedText: String): UpdateError? {
        val expected = parseChecksum(expectedText) ?: return UpdateError.ChecksumMissing
        return if (actualHex.lowercase(Locale.ROOT) == expected) null else UpdateError.HashMismatch
    }

    /** The signing certificates (as SHA-256 hex) of the file must be the same set as the installed app's, and not empty. */
    fun checkCertificates(installed: Set<String>, candidate: Set<String>): UpdateError? {
        if (installed.isEmpty() || candidate.isEmpty()) return UpdateError.CertUnavailable
        return if (installed == candidate) null else UpdateError.CertMismatch
    }

    /**
     * A release build (not debuggable) accepts only the pinned release certificate. A debuggable build, which only a
     * developer's own debug key can make, skips the pin so two debug builds can be tried against each other.
     */
    fun checkPinnedSigner(candidate: Set<String>, debuggable: Boolean): UpdateError? {
        if (debuggable) return null
        if (candidate.isEmpty()) return UpdateError.CertUnavailable
        return if (candidate == setOf(PINNED_SIGNER)) null else UpdateError.CertMismatch
    }
}
