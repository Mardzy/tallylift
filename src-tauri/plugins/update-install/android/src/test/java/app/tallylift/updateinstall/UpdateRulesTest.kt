package app.tallylift.updateinstall

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class UpdateRulesTest {
    private val version = "0.1.1"
    private val good = "https://github.com/Mardzy/tallylift/releases/download/v0.1.1/TallyLift-0.1.1.apk"
    private val hash = "a".repeat(64)

    // URL pin and asset name

    @Test
    fun acceptsTheReleaseAsset() {
        assertNull(UpdateRules.checkAssetUrl(good, version))
    }

    @Test
    fun refusesAnotherHost() {
        val url = good.replace("github.com", "evil.example")
        assertEquals(UpdateError.UrlNotAllowed, UpdateRules.checkAssetUrl(url, version))
    }

    @Test
    fun refusesHostsThatOnlyLookLikeGithub() {
        for (host in listOf("github.com.evil.example", "evil.example@github.com", "github.com:444", "xgithub.com")) {
            val url = good.replace("github.com", host)
            assertEquals(host, UpdateError.UrlNotAllowed, UpdateRules.checkAssetUrl(url, version))
        }
    }

    @Test
    fun refusesAnotherRepositoryOrOwner() {
        assertEquals(UpdateError.UrlNotAllowed, UpdateRules.checkAssetUrl(good.replace("Mardzy", "Other"), version))
        assertEquals(UpdateError.UrlNotAllowed, UpdateRules.checkAssetUrl(good.replace("tallylift/", "other/"), version))
    }

    @Test
    fun refusesPlainHttp() {
        assertEquals(UpdateError.UrlNotAllowed, UpdateRules.checkAssetUrl(good.replace("https", "http"), version))
    }

    @Test
    fun refusesTricksInThePath() {
        val prefix = "https://github.com/Mardzy/tallylift/releases/download/"
        for (url in listOf(
            "${prefix}v0.1.1/../../../../evil/x/TallyLift-0.1.1.apk",
            "${prefix}v0.1.1/%2e%2e/TallyLift-0.1.1.apk",
            "$good?x=1",
            "$good#x",
            "${prefix}v0.1.1/TallyLift-0.1.1.apk/extra",
            "${prefix}TallyLift-0.1.1.apk",
            "not a url",
        )) {
            assertEquals(url, UpdateError.UrlNotAllowed, UpdateRules.checkAssetUrl(url, version))
        }
    }

    @Test
    fun refusesATagThatIsNotTheVersion() {
        assertEquals(UpdateError.UrlNotAllowed, UpdateRules.checkAssetUrl(good.replace("/v0.1.1/", "/v0.1.2/"), version))
    }

    @Test
    fun refusesAWrongAssetName() {
        for (name in listOf("TallyLift-0.1.2.apk", "tallylift-0.1.1.apk", "TallyLift-0.1.1.apk.sha256", "evil.apk")) {
            val url = good.replace("TallyLift-0.1.1.apk", name)
            assertEquals(name, UpdateError.AssetName, UpdateRules.checkAssetUrl(url, version))
        }
    }

    @Test
    fun refusesAVersionThatIsNotAVersion() {
        assertEquals(UpdateError.AssetName, UpdateRules.checkAssetUrl(good, "latest"))
        assertEquals(UpdateError.AssetName, UpdateRules.checkAssetUrl(good, "0.1.1/../x"))
    }

    @Test
    fun theAssetNameIsTheOneTheReleaseWorkflowPublishes() {
        assertEquals("TallyLift-0.1.1.apk", UpdateRules.assetName("0.1.1"))
    }

    // Redirects

    @Test
    fun followsRedirectsToGithubHostsOnHttpsOnly() {
        assertNull(UpdateRules.checkRedirect("https://release-assets.githubusercontent.com/x?y=1"))
        for (host in UpdateRules.REDIRECT_HOSTS - "github.com") assertNull(host, UpdateRules.checkRedirect("https://$host/x"))
        for (url in listOf(
            "https://evil.example/x",
            "https://githubusercontent.com.evil.example/x",
            "https://evil.githubusercontent.com/x",
            "https://objects.githubusercontent.com:8443/x",
        )) {
            assertEquals(url, UpdateError.RedirectNotAllowed, UpdateRules.checkRedirect(url))
        }
        assertEquals(UpdateError.RedirectNotAllowed, UpdateRules.checkRedirect("http://release-assets.githubusercontent.com/x"))
        assertEquals(UpdateError.RedirectNotAllowed, UpdateRules.checkRedirect("https://user:pw@github.com/x"))
        assertEquals(UpdateError.RedirectNotAllowed, UpdateRules.checkRedirect("file:///data/x"))
        assertEquals(UpdateError.RedirectNotAllowed, UpdateRules.checkRedirect("https:///nohost"))
    }

    // Package name

    @Test
    fun acceptsOnlyOurPackage() {
        assertNull(UpdateRules.checkPackage("app.tallylift", "app.tallylift"))
        assertEquals(UpdateError.PackageMismatch, UpdateRules.checkPackage("com.evil.app", "app.tallylift"))
        assertEquals(UpdateError.PackageMismatch, UpdateRules.checkPackage(null, "app.tallylift"))
        // Even if the running app were somehow another package, nothing is installed for it.
        assertEquals(UpdateError.PackageMismatch, UpdateRules.checkPackage("app.tallylift", "com.other"))
    }

    // Version code

    @Test
    fun needsAHigherVersionCode() {
        assertNull(UpdateRules.checkVersionCode(2, 1))
        assertEquals(UpdateError.VersionNotNewer, UpdateRules.checkVersionCode(1, 1))
        assertEquals(UpdateError.VersionNotNewer, UpdateRules.checkVersionCode(1, 2))
        assertNull(UpdateRules.checkVersionCode(3_000_000_000L, 2_147_483_647L))
    }

    // Hash

    @Test
    fun comparesTheHashToTheChecksumAsset() {
        assertNull(UpdateRules.checkHash(hash, "$hash  TallyLift-0.1.1.apk\n"))
        assertNull(UpdateRules.checkHash(hash.uppercase(), hash))
        assertEquals(UpdateError.HashMismatch, UpdateRules.checkHash("b".repeat(64), "$hash  TallyLift-0.1.1.apk"))
    }

    @Test
    fun aMissingOrBrokenChecksumIsRefused() {
        for (text in listOf("", "   \n", "not a hash", "a".repeat(63), "a".repeat(65), "<html>404</html>")) {
            assertEquals(text, UpdateError.ChecksumMissing, UpdateRules.checkHash(hash, text))
        }
    }

    // Certificates

    @Test
    fun theCertificatesMustBeTheInstalledOnes() {
        assertNull(UpdateRules.checkCertificates(setOf("aa"), setOf("aa")))
        assertEquals(UpdateError.CertMismatch, UpdateRules.checkCertificates(setOf("aa"), setOf("bb")))
        assertEquals(UpdateError.CertMismatch, UpdateRules.checkCertificates(setOf("aa"), setOf("aa", "bb")))
        assertEquals(UpdateError.CertMismatch, UpdateRules.checkCertificates(setOf("aa", "bb"), setOf("aa")))
    }

    @Test
    fun noCertificateIsNotAMatch() {
        assertEquals(UpdateError.CertUnavailable, UpdateRules.checkCertificates(emptySet(), emptySet()))
        assertEquals(UpdateError.CertUnavailable, UpdateRules.checkCertificates(setOf("aa"), emptySet()))
        assertEquals(UpdateError.CertUnavailable, UpdateRules.checkCertificates(emptySet(), setOf("aa")))
    }

    @Test
    fun aReleaseBuildAcceptsOnlyThePinnedSigner() {
        val pinned = setOf(UpdateRules.PINNED_SIGNER)
        assertNull(UpdateRules.checkPinnedSigner(pinned, debuggable = false))
        assertEquals(UpdateError.CertMismatch, UpdateRules.checkPinnedSigner(setOf("aa"), debuggable = false))
        assertEquals(UpdateError.CertMismatch, UpdateRules.checkPinnedSigner(pinned + "aa", debuggable = false))
        assertEquals(UpdateError.CertUnavailable, UpdateRules.checkPinnedSigner(emptySet(), debuggable = false))
    }

    @Test
    fun theReleaseFingerprintIsTheOneInTheDocs() {
        assertEquals("d701811e6e4f1976eaa71ec181f9a067b030274e0293d61040355c2606668d49", UpdateRules.PINNED_SIGNER)
    }

    @Test
    fun aDebuggableBuildSkipsThePin() {
        assertNull(UpdateRules.checkPinnedSigner(setOf("aa"), debuggable = true))
    }

    @Test
    fun aGithubRedirectMustStayInThisRepositoryReleases() {
        val prefix = "https://github.com/Mardzy/tallylift/releases/download/"
        assertNull(UpdateRules.checkRedirect("${prefix}v0.1.1/TallyLift-0.1.1.apk"))
        assertEquals(UpdateError.RedirectNotAllowed, UpdateRules.checkRedirect("https://github.com/Other/repo/releases/download/v1/x.apk"))
        assertEquals(UpdateError.RedirectNotAllowed, UpdateRules.checkRedirect("https://github.com/Mardzy/tallylift/raw/main/x"))
        for (url in listOf("${prefix}../../../Other/repo/raw/x", "${prefix}%2e%2e/x", "${prefix}v1/..%2fx")) {
            assertEquals(url, UpdateError.RedirectNotAllowed, UpdateRules.checkRedirect(url))
        }
    }

    // Zero-tap request

    @Test
    fun zeroTapIsRequestedOnAndroid12AndNewer() {
        assertEquals(false, UpdateRules.requestsZeroTap(24))
        assertEquals(false, UpdateRules.requestsZeroTap(30))
        assertEquals(true, UpdateRules.requestsZeroTap(31))
        assertEquals(true, UpdateRules.requestsZeroTap(37))
    }

    // Codes

    @Test
    fun everyRefusalHasItsOwnCode() {
        val codes = UpdateError.values().map { it.code }
        assertEquals(codes.size, codes.toSet().size)
        assertEquals(true, codes.all { it.startsWith("ERR_") })
    }
}
