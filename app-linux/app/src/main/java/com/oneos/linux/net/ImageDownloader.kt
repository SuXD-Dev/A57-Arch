package com.oneos.linux.net

import com.oneos.linux.model.ImageCatalog
import com.oneos.linux.model.ImageManifest
import com.oneos.linux.model.ImagePartSpec
import com.oneos.linux.model.ReleaseCatalog
import com.oneos.linux.model.RemoteImageEntry
import com.oneos.linux.model.RemotePart
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.zip.GZIPInputStream

import java.io.FilterInputStream
import java.io.InputStream

data class DownloadOutcome(
    val file: File,
    val bytesWritten: Long,
    val sha256: String,
    val compressedSha256: String? = null,
)

private class DigestInputStream(
    input: InputStream,
    private val digest: MessageDigest,
) : FilterInputStream(input) {
    override fun read(): Int {
        val b = super.read()
        if (b >= 0) digest.update(b.toByte())
        return b
    }

    override fun read(b: ByteArray, off: Int, len: Int): Int {
        val n = super.read(b, off, len)
        if (n > 0) digest.update(b, off, n)
        return n
    }
}

/**
 * Reads split release assets as one continuous byte stream and checks every
 * part's size and SHA-256 before moving to the next part.
 */
private class PartSequenceInputStream(
    private val orderedParts: List<Pair<RemotePart, ImagePartSpec>>,
) : InputStream() {
    private var index = -1
    private var current: InputStream? = null
    private var connection: HttpURLConnection? = null
    private var digest: MessageDigest? = null
    private var partBytes = 0L
    private var done = false

    private fun openNext(): Boolean {
        index++
        if (index >= orderedParts.size) {
            done = true
            return false
        }
        val (part, spec) = orderedParts[index]
        val conn = (URL(part.downloadUrl).openConnection() as HttpURLConnection).apply {
            connectTimeout = 20_000
            readTimeout = 60_000
            instanceFollowRedirects = true
            setRequestProperty("User-Agent", "OneOS-Linux-App/0.1")
        }
        val code = try {
            conn.responseCode
        } catch (e: IOException) {
            conn.disconnect()
            throw e
        }
        if (code !in 200..299) {
            conn.disconnect()
            throw IOException("HTTP $code while downloading ${part.name}")
        }
        val announced = conn.contentLengthLong
        if (announced >= 0 && announced != spec.sizeBytes) {
            conn.disconnect()
            throw IOException(
                "Size mismatch for ${part.name}: expected ${spec.sizeBytes} bytes, server reported $announced",
            )
        }
        connection = conn
        current = conn.inputStream
        digest = MessageDigest.getInstance("SHA-256")
        partBytes = 0L
        return true
    }

    private fun closeCurrent() {
        try {
            current?.close()
        } catch (_: IOException) {
        }
        current = null
        connection?.disconnect()
        connection = null
        digest = null
    }

    private fun finishCurrentPart() {
        val (part, spec) = orderedParts[index]
        val actualBytes = partBytes
        val actualSha = digest!!.digest().joinToString("") { "%02x".format(it) }
        closeCurrent()
        if (actualBytes != spec.sizeBytes) {
            throw IOException("Part ${part.name} size mismatch: expected ${spec.sizeBytes} bytes, got $actualBytes")
        }
        if (!actualSha.equals(spec.sha256, ignoreCase = true)) {
            throw IOException("Part ${part.name} SHA-256 mismatch: expected ${spec.sha256}, got $actualSha")
        }
    }

    override fun read(): Int {
        val one = ByteArray(1)
        val n = read(one, 0, 1)
        return if (n < 0) -1 else one[0].toInt() and 0xFF
    }

    override fun read(b: ByteArray, off: Int, len: Int): Int {
        if (len == 0) return 0
        while (!done) {
            if (current == null && !openNext()) return -1
            val n = current!!.read(b, off, len)
            if (n > 0) {
                digest!!.update(b, off, n)
                partBytes += n
                return n
            }
            if (n < 0) {
                finishCurrentPart()
            }
        }
        return -1
    }

    override fun close() {
        done = true
        closeCurrent()
    }
}

object ImageDownloader {

    private const val PROGRESS_STEP_BYTES = 4L * 1024L * 1024L

    fun fetchReleases(apiUrl: String = ImageCatalog.DEFAULT_RELEASES_API): List<RemoteImageEntry> =
        fetchReleaseCatalog(apiUrl).images

    fun fetchReleaseCatalog(apiUrl: String = ImageCatalog.DEFAULT_RELEASES_API): ReleaseCatalog {
        require(ImageCatalog.isValidHttpsUrl(apiUrl)) { "Only HTTPS URLs are allowed" }
        val conn = (URL(apiUrl).openConnection() as HttpURLConnection).apply {
            connectTimeout = 15_000
            readTimeout = 20_000
            requestMethod = "GET"
            setRequestProperty("Accept", "application/vnd.github+json")
            setRequestProperty("User-Agent", "OneOS-Linux-App/0.1")
        }
        try {
            val code = conn.responseCode
            if (code !in 200..299) {
                throw IOException("HTTP $code while querying Releases")
            }
            val body = conn.inputStream.bufferedReader().use { it.readText() }
            return ImageCatalog.parseGitHubReleasesCatalog(body)
        } finally {
            conn.disconnect()
        }
    }

    fun fetchImageManifest(url: String): ImageManifest {
        require(ImageCatalog.isValidHttpsUrl(url)) { "Only HTTPS URLs are allowed" }
        val conn = (URL(url).openConnection() as HttpURLConnection).apply {
            connectTimeout = 15_000
            readTimeout = 20_000
            requestMethod = "GET"
            instanceFollowRedirects = true
            setRequestProperty("User-Agent", "OneOS-Linux-App/0.1")
        }
        try {
            val code = conn.responseCode
            if (code !in 200..299) {
                throw IOException("HTTP $code while fetching image manifest")
            }
            val body = conn.inputStream.bufferedReader().use { it.readText() }
            return ImageCatalog.parseImageManifest(body)
        } finally {
            conn.disconnect()
        }
    }

    /**
     * Downloads a gzipped image split across several HTTPS assets, streaming the
     * parts in manifest order through GZIPInputStream and verifying each part plus
     * the final uncompressed image.
     */
    fun downloadMultipartImage(
        entry: RemoteImageEntry,
        destFile: File,
        onProgress: (downloadedBytes: Long, totalBytes: Long) -> Unit,
    ): DownloadOutcome {
        val manifestUrl = entry.manifestUrl
            ?: throw IOException("Image manifest URL is missing")
        if (entry.parts.isEmpty()) throw IOException("Image has no download parts")
        val manifest = fetchImageManifest(manifestUrl)
        val catalogParts = entry.parts.associateBy { it.name }
        val ordered = manifest.parts.map { spec ->
            val part = catalogParts[spec.name]
                ?: throw IOException("Release is missing image part ${spec.name}")
            val catalogSha = part.expectedSha256
            if (!catalogSha.isNullOrBlank() && !catalogSha.equals(spec.sha256, ignoreCase = true)) {
                throw IOException("Manifest and release digest disagree for ${part.name}")
            }
            part to spec
        }
        manifest.compressedSizeBytes?.let { expectedCompressed ->
            val actualCompressed = ordered.sumOf { it.second.sizeBytes }
            if (actualCompressed != expectedCompressed) {
                throw IOException("Manifest parts total $actualCompressed bytes, expected $expectedCompressed")
            }
        }

        destFile.parentFile?.mkdirs()
        val outMd = MessageDigest.getInstance("SHA-256")
        var written = 0L
        var lastReported = -1L
        onProgress(0L, manifest.sizeBytes)
        PartSequenceInputStream(ordered).use { partsIn ->
            GZIPInputStream(partsIn, 1 shl 16).use { input ->
                FileOutputStream(destFile).use { out ->
                    val buf = ByteArray(1 shl 17)
                    while (true) {
                        val n = input.read(buf)
                        if (n <= 0) break
                        out.write(buf, 0, n)
                        outMd.update(buf, 0, n)
                        written += n
                        if (written - lastReported >= PROGRESS_STEP_BYTES) {
                            lastReported = written
                            onProgress(written, manifest.sizeBytes)
                        }
                    }
                }
            }
        }
        val sha = outMd.digest().joinToString("") { "%02x".format(it) }
        if (written != manifest.sizeBytes) {
            throw IOException("Image size mismatch: expected ${manifest.sizeBytes} bytes, got $written")
        }
        if (!sha.equals(manifest.sha256, ignoreCase = true)) {
            throw IOException("Image SHA-256 mismatch: expected ${manifest.sha256}, got $sha")
        }
        onProgress(written, manifest.sizeBytes)
        return DownloadOutcome(destFile, written, sha)
    }

    fun downloadImage(
        url: String,
        destFile: File,
        gunzip: Boolean,
        onProgress: (downloadedBytes: Long, totalBytes: Long) -> Unit,
    ): DownloadOutcome {
        require(ImageCatalog.isValidHttpsUrl(url)) { "Only HTTPS URLs are allowed" }
        val conn = (URL(url).openConnection() as HttpURLConnection).apply {
            connectTimeout = 20_000
            readTimeout = 60_000
            instanceFollowRedirects = true
            setRequestProperty("User-Agent", "OneOS-Linux-App/0.1")
        }
        try {
            val code = conn.responseCode
            if (code !in 200..299) {
                throw IOException("HTTP $code while downloading file")
            }
            val total = conn.contentLengthLong
            destFile.parentFile?.mkdirs()
            val outMd = MessageDigest.getInstance("SHA-256")
            val gzMd = if (gunzip) MessageDigest.getInstance("SHA-256") else null
            var written = 0L
            conn.inputStream.use { rawIn ->
                val countedRaw = if (gzMd != null) DigestInputStream(rawIn, gzMd) else rawIn
                val input = if (gunzip) GZIPInputStream(countedRaw, 1 shl 16) else countedRaw
                FileOutputStream(destFile).use { out ->
                    val buf = ByteArray(1 shl 17)
                    while (true) {
                        val n = input.read(buf)
                        if (n <= 0) break
                        out.write(buf, 0, n)
                        outMd.update(buf, 0, n)
                        written += n
                        onProgress(written, if (gunzip) -1L else total)
                    }
                }
            }
            val sha = outMd.digest().joinToString("") { "%02x".format(it) }
            val gzSha = gzMd?.digest()?.joinToString("") { "%02x".format(it) }
            return DownloadOutcome(destFile, written, sha, gzSha)
        } finally {
            conn.disconnect()
        }
    }
}
