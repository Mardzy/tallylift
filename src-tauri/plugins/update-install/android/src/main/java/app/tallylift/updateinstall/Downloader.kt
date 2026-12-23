package app.tallylift.updateinstall

import java.io.File
import java.io.IOException
import java.net.ConnectException
import java.net.HttpURLConnection
import java.net.URI
import java.net.URL
import java.net.UnknownHostException
import java.security.MessageDigest

/** Download over https into a file, and nothing else: no cookies, no credentials, redirects only to https. */
internal class Downloader {
    class Result(val sha256Hex: String, val bytes: Long)

    /** Open [url] and follow redirects by hand so every hop is checked. The caller closes the connection. */
    private fun open(url: String): HttpURLConnection {
        var current = url
        for (hop in 0..UpdateRules.MAX_REDIRECTS) {
            val connection = try {
                URL(current).openConnection() as HttpURLConnection
            } catch (e: IOException) {
                throw UpdateException(UpdateError.Download)
            }
            connection.instanceFollowRedirects = false
            connection.connectTimeout = CONNECT_TIMEOUT_MS
            connection.readTimeout = READ_TIMEOUT_MS
            connection.useCaches = false
            val status = try {
                connection.responseCode
            } catch (e: UnknownHostException) {
                connection.disconnect()
                throw UpdateException(UpdateError.Offline)
            } catch (e: ConnectException) {
                connection.disconnect()
                throw UpdateException(UpdateError.Offline)
            } catch (e: IOException) {
                connection.disconnect()
                throw UpdateException(UpdateError.Download)
            }
            if (status in REDIRECTS) {
                val location = connection.getHeaderField("Location")
                connection.disconnect()
                if (location == null) throw UpdateException(UpdateError.Download)
                val absolute = try {
                    URI(current).resolve(location).toString()
                } catch (e: Exception) {
                    throw UpdateException(UpdateError.RedirectNotAllowed)
                }
                UpdateRules.checkRedirect(absolute)?.let { throw UpdateException(it) }
                current = absolute
                continue
            }
            if (status != HttpURLConnection.HTTP_OK) {
                connection.disconnect()
                throw UpdateException(UpdateError.Download)
            }
            return connection
        }
        throw UpdateException(UpdateError.RedirectNotAllowed)
    }

    /** A small text file, such as the `.sha256` asset. A missing file is [UpdateError.ChecksumMissing]. */
    fun text(url: String, maxBytes: Int): String {
        val connection = try {
            open(url)
        } catch (e: UpdateException) {
            throw if (e.error == UpdateError.Download) UpdateException(UpdateError.ChecksumMissing) else e
        }
        try {
            val bytes = connection.inputStream.use { it.readNBytesCompat(maxBytes + 1) }
            if (bytes.size > maxBytes) throw UpdateException(UpdateError.ChecksumMissing)
            return String(bytes, Charsets.UTF_8)
        } catch (e: IOException) {
            throw UpdateException(UpdateError.Download)
        } finally {
            connection.disconnect()
        }
    }

    /** Stream [url] into [target], hashing as it goes. [onProgress] gets (received, total); total is 0 when unknown. */
    fun file(url: String, target: File, maxBytes: Long, onProgress: (Long, Long) -> Unit): Result {
        val connection = open(url)
        try {
            val total = connection.contentLengthLong.coerceAtLeast(0L)
            if (total > maxBytes) throw UpdateException(UpdateError.TooLarge)
            val digest = MessageDigest.getInstance("SHA-256")
            var received = 0L
            connection.inputStream.use { input ->
                target.outputStream().use { output ->
                    val buffer = ByteArray(BUFFER_BYTES)
                    while (true) {
                        val read = input.read(buffer)
                        if (read < 0) break
                        received += read
                        if (received > maxBytes) throw UpdateException(UpdateError.TooLarge)
                        digest.update(buffer, 0, read)
                        output.write(buffer, 0, read)
                        onProgress(received, total)
                    }
                }
            }
            if (total > 0 && received != total) throw UpdateException(UpdateError.Download)
            return Result(hex(digest.digest()), received)
        } catch (e: IOException) {
            throw UpdateException(UpdateError.Download)
        } finally {
            connection.disconnect()
        }
    }

    private fun java.io.InputStream.readNBytesCompat(limit: Int): ByteArray {
        val out = java.io.ByteArrayOutputStream()
        val buffer = ByteArray(1024)
        while (out.size() < limit) {
            val read = read(buffer, 0, minOf(buffer.size, limit - out.size()))
            if (read < 0) break
            out.write(buffer, 0, read)
        }
        return out.toByteArray()
    }

    companion object {
        private const val CONNECT_TIMEOUT_MS = 15_000
        private const val READ_TIMEOUT_MS = 30_000
        private const val BUFFER_BYTES = 64 * 1024
        private val REDIRECTS = setOf(301, 302, 303, 307, 308)

        fun hex(bytes: ByteArray): String = bytes.joinToString("") { "%02x".format(it) }

        fun sha256Hex(file: File): String {
            val digest = MessageDigest.getInstance("SHA-256")
            file.inputStream().use { input ->
                val buffer = ByteArray(BUFFER_BYTES)
                while (true) {
                    val read = input.read(buffer)
                    if (read < 0) break
                    digest.update(buffer, 0, read)
                }
            }
            return hex(digest.digest())
        }
    }
}
