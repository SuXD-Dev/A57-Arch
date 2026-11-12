package com.oneos.linux

import com.oneos.linux.model.ImageCatalog
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

class ImageCatalogTest {

    private val part1Sha = "11".repeat(32)
    private val part2Sha = "22".repeat(32)
    private val imageSha = "33".repeat(32)
    private val stageSha = "44".repeat(32)

    private val manifestJson = """
        {
          "format": 1,
          "device": "a57",
          "distro": "plasma-mobile",
          "version": "0.1.0",
          "image": "onea57-a57-plasma-mobile-v0.1.0.ext4",
          "compression": "gzip",
          "size_bytes": 10737418240,
          "sha256": "$imageSha",
          "compressed_size_bytes": 3000,
          "compressed_sha256": "${"55".repeat(32)}",
          "parts": [
            {"name": "onea57-a57-plasma-mobile-v0.1.0.ext4.gz.part-001", "size_bytes": 1000, "sha256": "$part1Sha"},
            {"name": "onea57-a57-plasma-mobile-v0.1.0.ext4.gz.part-002", "size_bytes": 2000, "sha256": "$part2Sha"}
          ]
        }
    """.trimIndent()

    @Test
    fun parsesSplitImageManifest() {
        val manifest = ImageCatalog.parseImageManifest(manifestJson)
        assertEquals(1, manifest.format)
        assertEquals("onea57-a57-plasma-mobile-v0.1.0.ext4", manifest.image)
        assertEquals("gzip", manifest.compression)
        assertEquals(10_737_418_240L, manifest.sizeBytes)
        assertEquals(imageSha, manifest.sha256)
        assertEquals(3000L, manifest.compressedSizeBytes)
        assertEquals(2, manifest.parts.size)
        assertEquals(part1Sha, manifest.parts[0].sha256)
        assertEquals(2000L, manifest.parts[1].sizeBytes)
    }

    @Test
    fun groupsSplitImagePartsAndPairsWithA57Stage() {
        val json = """
            [
              {
                "tag_name": "v0.1.0",
                "assets": [
                  {
                    "name": "onea57-a57-plasma-mobile-v0.1.0.ext4.gz.part-002",
                    "browser_download_url": "https://github.com/SuXD-Dev/A57-Arch/releases/download/v0.1.0/onea57-a57-plasma-mobile-v0.1.0.ext4.gz.part-002",
                    "size": 2000,
                    "digest": "sha256:$part2Sha"
                  },
                  {
                    "name": "onea57.apk",
                    "browser_download_url": "https://github.com/SuXD-Dev/A57-Arch/releases/download/v0.1.0/onea57.apk",
                    "size": 15000000
                  },
                  {
                    "name": "onea57-a57-stage-v0.1.0.tar.gz",
                    "browser_download_url": "https://github.com/SuXD-Dev/A57-Arch/releases/download/v0.1.0/onea57-a57-stage-v0.1.0.tar.gz",
                    "size": 21000000,
                    "digest": "sha256:$stageSha"
                  },
                  {
                    "name": "onea57-a57-plasma-mobile-v0.1.0.manifest.json",
                    "browser_download_url": "https://github.com/SuXD-Dev/A57-Arch/releases/download/v0.1.0/onea57-a57-plasma-mobile-v0.1.0.manifest.json",
                    "size": 800
                  },
                  {
                    "name": "onea57-a57-plasma-mobile-v0.1.0.ext4.gz.part-001",
                    "browser_download_url": "https://github.com/SuXD-Dev/A57-Arch/releases/download/v0.1.0/onea57-a57-plasma-mobile-v0.1.0.ext4.gz.part-001",
                    "size": 1000,
                    "digest": "sha256:$part1Sha"
                  }
                ]
              }
            ]
        """.trimIndent()

        val catalog = ImageCatalog.parseGitHubReleasesCatalog(json)
        assertEquals(1, catalog.stages.size)
        assertEquals(1, catalog.images.size)

        val entry = catalog.images.single()
        assertEquals("onea57-a57-plasma-mobile-v0.1.0.ext4.gz", entry.name)
        assertEquals("a57", entry.deviceId)
        assertEquals("plasma-mobile", entry.distro)
        assertEquals(3000L, entry.sizeBytes)
        assertTrue(entry.isMultipart)
        assertNull(entry.expectedSha256)
        assertEquals(
            "https://github.com/SuXD-Dev/A57-Arch/releases/download/v0.1.0/onea57-a57-plasma-mobile-v0.1.0.manifest.json",
            entry.manifestUrl,
        )
        assertEquals(
            listOf(
                "onea57-a57-plasma-mobile-v0.1.0.ext4.gz.part-001",
                "onea57-a57-plasma-mobile-v0.1.0.ext4.gz.part-002",
            ),
            entry.parts.map { it.name },
        )
        assertEquals(part1Sha, entry.parts[0].expectedSha256)
        assertNotNull(entry.stageBundle)
        assertEquals("a57", entry.stageBundle?.deviceId)
        assertEquals(stageSha, entry.stageBundle?.expectedSha256)
    }

    @Test
    fun partAssetsWithoutManifestAreNotListedAsImages() {
        val json = """
            [
              {
                "tag_name": "v0.1.0",
                "assets": [
                  {
                    "name": "onea57-a57-plasma-mobile-v0.1.0.ext4.gz.part-001",
                    "browser_download_url": "https://github.com/SuXD-Dev/A57-Arch/releases/download/v0.1.0/onea57-a57-plasma-mobile-v0.1.0.ext4.gz.part-001",
                    "size": 1000
                  }
                ]
              }
            ]
        """.trimIndent()
        assertTrue(ImageCatalog.parseGitHubReleases(json).isEmpty())
    }

    @Test
    fun parsesPartNamesAndRejectsUnrelatedFiles() {
        val parsed = ImageCatalog.parsePartName("onea57-a57-plasma-mobile-v0.1.0.ext4.gz.part-012")
        assertNotNull(parsed)
        assertEquals("onea57-a57-plasma-mobile-v0.1.0", parsed?.base)
        assertEquals("ext4", parsed?.extension)
        assertEquals(12, parsed?.index)
        assertNull(ImageCatalog.parsePartName("onea57-a57-plasma-mobile-v0.1.0.ext4.gz"))
        assertNull(ImageCatalog.parsePartName("onea57-a57-plasma-mobile-v0.1.0.ext4.gz.part-1"))
        assertFalse(ImageCatalog.isSupportedImageName("onea57-a57-plasma-mobile-v0.1.0.manifest.json"))
    }

    @Test
    fun rejectsMalformedManifests() {
        assertThrows(IllegalArgumentException::class.java) {
            ImageCatalog.parseImageManifest(manifestJson.replace("\"format\": 1", "\"format\": 2"))
        }
        assertThrows(IllegalArgumentException::class.java) {
            ImageCatalog.parseImageManifest(manifestJson.replace("\"compression\": \"gzip\"", "\"compression\": \"zstd\""))
        }
        assertThrows(IllegalArgumentException::class.java) {
            ImageCatalog.parseImageManifest(manifestJson.replace(imageSha, "not-a-sha"))
        }
        assertThrows(IllegalArgumentException::class.java) {
            ImageCatalog.parseImageManifest(manifestJson.replace("\"compressed_size_bytes\": 3000", "\"compressed_size_bytes\": 3001"))
        }
        assertThrows(IllegalArgumentException::class.java) {
            ImageCatalog.parseImageManifest(manifestJson.replace("\"parts\": [", "\"parts\": [{\"name\": \"../evil\", \"size_bytes\": 1, \"sha256\": \"$part1Sha\"},"))
        }
    }
}
