package com.oneos.linux.model

import org.json.JSONArray
import org.json.JSONObject

data class RemoteStageEntry(
    val name: String,
    val tag: String,
    val deviceId: String,
    val downloadUrl: String,
    val sizeBytes: Long,
    val expectedSha256: String? = null,
)

data class RemoteImageEntry(
    val name: String,
    val tag: String,
    val distro: String,
    val downloadUrl: String,
    val sizeBytes: Long,
    val expectedSha256: String? = null,
    val deviceId: String = "",
    val stageBundle: RemoteStageEntry? = null,
    val manifestUrl: String? = null,
    val parts: List<RemotePart> = emptyList(),
) {
    val isGzipped: Boolean
        get() = name.endsWith(".gz", ignoreCase = true) || downloadUrl.endsWith(".gz", ignoreCase = true)

    /** Split `.ext4.gz.part-NNN` image described by a `.manifest.json` asset. */
    val isMultipart: Boolean
        get() = parts.isNotEmpty() && !manifestUrl.isNullOrBlank()
}

data class RemotePart(
    val name: String,
    val downloadUrl: String,
    val sizeBytes: Long,
    val expectedSha256: String? = null,
)

data class ImagePartSpec(
    val name: String,
    val sizeBytes: Long,
    val sha256: String,
)

data class ImageManifest(
    val format: Int,
    val image: String,
    val compression: String,
    val sizeBytes: Long,
    val sha256: String,
    val compressedSizeBytes: Long? = null,
    val compressedSha256: String? = null,
    val parts: List<ImagePartSpec>,
)

data class ParsedPartName(
    val base: String,
    val extension: String,
    val index: Int,
)

data class ReleaseCatalog(
    val images: List<RemoteImageEntry>,
    val stages: List<RemoteStageEntry>,
)

object ImageCatalog {
    const val DEFAULT_RELEASES_API = "https://api.github.com/repos/SuXD-Dev/A57-Arch/releases"
    const val MANIFEST_SUFFIX = ".manifest.json"

    val SUPPORTED_DISTROS = listOf("arch", "plasma-mobile", "omarchy", "debian", "ubuntu")

    private val SHA256_RE = Regex("^[0-9a-fA-F]{64}$")
    private val PART_NAME_RE = Regex("^(.+)\\.(ext4|erofs|raw)\\.gz\\.part-(\\d{3,6})$", RegexOption.IGNORE_CASE)
    private val SAFE_NAME_RE = Regex("^[A-Za-z0-9][A-Za-z0-9._+-]*$")

    private data class IndexedPart(val parsed: ParsedPartName, val part: RemotePart)

    /** Parses `onea57-a57-plasma-mobile-v0.1.0.ext4.gz.part-001`. */
    fun parsePartName(name: String): ParsedPartName? {
        val match = PART_NAME_RE.matchEntire(name.trim()) ?: return null
        val index = match.groupValues[3].toIntOrNull() ?: return null
        return ParsedPartName(
            base = match.groupValues[1],
            extension = match.groupValues[2].lowercase(),
            index = index,
        )
    }

    /** Parses the JSON manifest that describes a split gzipped image. */
    fun parseImageManifest(jsonText: String): ImageManifest {
        val obj = try {
            JSONObject(jsonText.trim())
        } catch (e: Exception) {
            throw IllegalArgumentException("Invalid image manifest JSON", e)
        }
        val format = obj.optInt("format", -1)
        require(format == 1) { "Unsupported image manifest format: $format" }
        val image = obj.optString("image", "").trim()
        require(image.isNotBlank()) { "Image manifest has no image name" }
        val compression = obj.optString("compression", "").trim().lowercase()
        require(compression == "gzip") { "Unsupported image compression in manifest: $compression" }
        val sha = obj.optString("sha256", "").trim().lowercase()
        require(SHA256_RE.matches(sha)) { "Invalid image SHA-256 in manifest" }
        val sizeBytes = obj.optLong("size_bytes", -1L)
        require(sizeBytes > 0L) { "Invalid image size in manifest" }
        val compressedSize = obj.optLong("compressed_size_bytes", 0L).takeIf { it > 0L }
        val compressedSha = obj.optString("compressed_sha256", "").trim().lowercase().takeIf { it.isNotEmpty() }
        require(compressedSha == null || SHA256_RE.matches(compressedSha)) { "Invalid compressed SHA-256 in manifest" }
        val partsJson = obj.optJSONArray("parts")
        require(partsJson != null && partsJson.length() > 0) { "Image manifest has no parts" }
        val seen = mutableSetOf<String>()
        val parts = ArrayList<ImagePartSpec>(partsJson.length())
        for (i in 0 until partsJson.length()) {
            val part = partsJson.optJSONObject(i)
                ?: throw IllegalArgumentException("Invalid manifest part #${i + 1}")
            val name = part.optString("name", "").trim()
            require(SAFE_NAME_RE.matches(name)) { "Invalid manifest part name #${i + 1}" }
            require(seen.add(name)) { "Duplicate manifest part: $name" }
            val partSize = part.optLong("size_bytes", -1L)
            require(partSize > 0L) { "Invalid size for manifest part $name" }
            val partSha = part.optString("sha256", "").trim().lowercase()
            require(SHA256_RE.matches(partSha)) { "Invalid SHA-256 for manifest part $name" }
            parts.add(ImagePartSpec(name = name, sizeBytes = partSize, sha256 = partSha))
        }
        if (compressedSize != null) {
            require(parts.sumOf { it.sizeBytes } == compressedSize) {
                "Manifest part sizes do not add up to compressed_size_bytes"
            }
        }
        return ImageManifest(
            format = format,
            image = image,
            compression = compression,
            sizeBytes = sizeBytes,
            sha256 = sha,
            compressedSizeBytes = compressedSize,
            compressedSha256 = compressedSha,
            parts = parts,
        )
    }

    fun inferDistro(filename: String): String {
        val lower = filename.lowercase()
        return when {
            lower.contains("plasma-mobile") || lower.contains("pmos") -> "plasma-mobile"
            lower.contains("omarchy") -> "omarchy"
            lower.contains("debian") -> "debian"
            lower.contains("ubuntu") -> "ubuntu"
            lower.contains("arch") -> "arch"
            else -> "plasma-mobile"
        }
    }

    fun inferDeviceId(filename: String): String {
        val lower = filename.lowercase()
        return when {
            lower.contains("a57") || lower.contains("a576") -> "a57"
            lower.contains("s25") -> "s25"
            lower.contains("x400") -> "x400"
            else -> ""
        }
    }

    fun isSupportedImageName(name: String): Boolean {
        val lower = name.lowercase()
        return lower.endsWith(".ext4") ||
            lower.endsWith(".erofs") ||
            lower.endsWith(".raw") ||
            lower.endsWith(".img") ||
            lower.endsWith(".ext4.gz") ||
            lower.endsWith(".erofs.gz") ||
            lower.endsWith(".raw.gz")
    }

    fun isSupportedStageName(name: String): Boolean {
        val lower = name.lowercase()
        return lower.contains("stage") && (lower.endsWith(".tar.gz") || lower.endsWith(".tgz"))
    }

    fun isValidHttpsUrl(url: String): Boolean {
        val trimmed = url.trim()
        return trimmed.startsWith("https://") && trimmed.length > 12 && !trimmed.any { it.isWhitespace() }
    }

    fun parseGitHubReleases(jsonText: String): List<RemoteImageEntry> =
        parseGitHubReleasesCatalog(jsonText).images

    fun parseGitHubReleasesCatalog(jsonText: String): ReleaseCatalog {
        val trimmed = jsonText.trim()
        if (trimmed.isEmpty()) return ReleaseCatalog(emptyList(), emptyList())
        val releases: JSONArray = if (trimmed.startsWith("[")) {
            JSONArray(trimmed)
        } else {
            JSONArray().put(JSONObject(trimmed))
        }
        val allImages = mutableListOf<RemoteImageEntry>()
        val allStages = mutableListOf<RemoteStageEntry>()
        for (i in 0 until releases.length()) {
            val rel = releases.optJSONObject(i) ?: continue
            val tag = rel.optString("tag_name", "release")
            val assets = rel.optJSONArray("assets") ?: continue
            val relImages = mutableListOf<RemoteImageEntry>()
            val relStages = mutableListOf<RemoteStageEntry>()
            val relManifests = mutableListOf<Pair<String, String>>()
            val relParts = mutableListOf<RemotePart>()
            for (j in 0 until assets.length()) {
                val a = assets.optJSONObject(j) ?: continue
                val name = a.optString("name", "")
                val url = a.optString("browser_download_url", "")
                val size = a.optLong("size", 0L)
                if (name.isBlank() || !isValidHttpsUrl(url)) continue
                val digest = a.optString("digest", "")
                    .removePrefix("sha256:")
                    .takeIf { SHA256_RE.matches(it) }
                    ?.lowercase()
                when {
                    isSupportedStageName(name) -> {
                        relStages.add(
                            RemoteStageEntry(
                                name = name,
                                tag = tag,
                                deviceId = inferDeviceId(name),
                                downloadUrl = url,
                                sizeBytes = size,
                                expectedSha256 = digest,
                            ),
                        )
                    }
                    name.endsWith(MANIFEST_SUFFIX) && name.length > MANIFEST_SUFFIX.length -> {
                        relManifests.add(name to url)
                    }
                    parsePartName(name) != null -> {
                        relParts.add(
                            RemotePart(
                                name = name,
                                downloadUrl = url,
                                sizeBytes = size,
                                expectedSha256 = digest,
                            ),
                        )
                    }
                    isSupportedImageName(name) -> {
                        relImages.add(
                            RemoteImageEntry(
                                name = name,
                                tag = tag,
                                distro = inferDistro(name),
                                downloadUrl = url,
                                sizeBytes = size,
                                expectedSha256 = digest,
                                deviceId = inferDeviceId(name),
                            ),
                        )
                    }
                }
            }
            for ((manifestName, manifestUrl) in relManifests) {
                val base = manifestName.removeSuffix(MANIFEST_SUFFIX)
                val indexed = relParts.mapNotNull { part ->
                    val parsed = parsePartName(part.name) ?: return@mapNotNull null
                    if (parsed.base == base) IndexedPart(parsed, part) else null
                }.sortedBy { it.parsed.index }
                if (indexed.isEmpty()) continue
                val ext = indexed.first().parsed.extension
                if (indexed.any { it.parsed.extension != ext }) continue
                if (indexed.map { it.parsed.index }.toSet().size != indexed.size) continue
                val artifactName = "$base.$ext.gz"
                relImages.add(
                    RemoteImageEntry(
                        name = artifactName,
                        tag = tag,
                        distro = inferDistro(artifactName),
                        downloadUrl = manifestUrl,
                        sizeBytes = indexed.sumOf { it.part.sizeBytes },
                        expectedSha256 = null,
                        deviceId = inferDeviceId(artifactName),
                        manifestUrl = manifestUrl,
                        parts = indexed.map { it.part },
                    ),
                )
            }
            allStages.addAll(relStages)
            for (img in relImages) {
                val matchedStage = relStages.firstOrNull { st ->
                    img.deviceId.isNotBlank() && st.deviceId == img.deviceId
                } ?: relStages.singleOrNull()
                allImages.add(img.copy(stageBundle = matchedStage))
            }
        }
        return ReleaseCatalog(allImages, allStages)
    }
}
