#!/system/bin/sh
# SPDX-License-Identifier: Apache-2.0
# OneOS Linux on Galaxy A57 5G (SM-A576B): native on-device rootfs builder.
#
# Builds Arch Linux ARM aarch64 + KDE Plasma Mobile + radv-xclipse directly on the phone
# (aarch64 host == aarch64 guest, no qemu) inside /data/local/tmp/guloso-build, then packs the
# rootfs into a direct-RW ext4 image at /data/local/tmp/oneos/system.raw (+ rootfs.id and
# rootfs.distro). Nothing outside /data/local/tmp is written; no partition is touched.
#
# Expected assets (pushed to /data/local/tmp/guloso-build/assets beforehand):
#   ArchLinuxARM-aarch64-latest.tar.gz, PACKAGES, image-conf/, hooks/, kwinrc-keyboard,
#   qml/{apply-qml-patches.sh,patches/}, radv/{libvulkan_radeon.so,radeon_xclipse_icd.aarch64.json,NOTICE.txt,README.txt}
# This script itself and stage-*.sh live in /data/local/tmp/guloso-build/assets/ too.
#
# Usage (as root): sh /data/local/tmp/guloso-build/assets/ondevice-build.sh
# Resumable: completed stages are marked in /data/local/tmp/guloso-build/state/.
set -eu

BB=/data/adb/ksu/bin/busybox
B=/data/local/tmp/guloso-build
R=$B/rootfs
A=$B/assets
ST=$B/state
STAGE=/data/local/tmp/oneos

mkdir -p "$B" "$ST" "$STAGE"

log() { echo "[guloso-a57 $(date +%H:%M:%S)] $*"; }
chk() { [ -f "$ST/$1" ]; }
mark() { : > "$ST/$1"; }

mount_all() {
    mkdir -p "$R/dev/pts" "$R/proc" "$R/sys" "$R/tmp" "$R/etc"
    chmod 1777 "$R/tmp" 2>/dev/null || true
    for m in dev dev/pts proc sys; do
        if ! grep -q " $R/$m " /proc/mounts 2>/dev/null; then
            $BB mount --bind "/$m" "$R/$m" || { log "FATAL: bind mount /$m failed"; exit 1; }
        fi
    done
    # The phone's resolver lives in netd; write the Wi-Fi DNS servers into the chroot
    rm -f "$R/etc/resolv.conf"
    printf '%s\n' \
        'nameserver 192.168.1.1' \
        'nameserver 201.77.112.3' \
        'nameserver 201.77.112.48' > "$R/etc/resolv.conf"
}

umount_all() {
    for m in dev/pts dev sys proc; do
        $BB umount -l "$R/$m" 2>/dev/null || true
    done
}

chr() {
    $BB chroot "$R" /usr/bin/env -i PATH=/usr/bin:/usr/sbin:/bin:/sbin HOME=/root LC_ALL=C TERM=dumb \
        sh "$@"
}

[ -f "$A/ArchLinuxARM-aarch64-latest.tar.gz" ] || { log "FATAL: missing ALARM tarball in $A"; exit 1; }
for f in stage-base.sh stage-install.sh stage-config.sh PACKAGES; do
    [ -f "$A/$f" ] || { log "FATAL: missing asset $A/$f"; exit 1; }
done
[ -f "$A/radv/libvulkan_radeon.so" ] && [ -f "$A/radv/radeon_xclipse_icd.aarch64.json" ] || { log "FATAL: missing radv-xclipse asset"; exit 1; }

log "=== start: battery $(cat /sys/class/power_supply/battery/capacity 2>/dev/null)% / $(cat /sys/class/power_supply/battery/status 2>/dev/null), free $(df -h /data/local/tmp | $BB tail -n 1 | $BB awk '{print $4}') ==="

if ! chk extracted; then
    umount_all
    $BB rm -rf "$R"
    mkdir -p "$R"
    log "extracting ArchLinuxARM-aarch64-latest.tar.gz into $R ..."
    tar -xzf "$A/ArchLinuxARM-aarch64-latest.tar.gz" -C "$R" --numeric-owner || { log "FATAL: tar extraction failed"; exit 1; }
    chmod 1777 "$R/tmp" 2>/dev/null || true
    mark extracted
    log "base extracted ($(du -sh "$R" 2>/dev/null | $BB cut -f1))"
fi

mount_all

# Stage in the chroot-visible assets (/tmp/oneos-build inside the rootfs)
rm -rf "$R/tmp/oneos-build" "$R/tmp"/oneos-stage-*.sh
mkdir -p "$R/tmp/oneos-build"
for d in image-conf hooks qml radv; do
    if [ -e "$A/$d" ]; then cp -a "$A/$d" "$R/tmp/oneos-build/"; fi
done
for f in PACKAGES kwinrc-keyboard; do
    if [ -f "$A/$f" ]; then cp -f "$A/$f" "$R/tmp/oneos-build/"; fi
done
cp -f "$A"/stage-*.sh "$R/tmp/"
chmod -R a+rX "$R/tmp/oneos-build" 2>/dev/null || true
chmod 755 "$R/tmp"/oneos-stage-*.sh "$R/tmp/oneos-build/qml/apply-qml-patches.sh" 2>/dev/null || true

if ! chk base; then
    log "=== stage base: pacman-key + pacman -Syu ==="
    chr /tmp/stage-base.sh
    mark base
    log "=== base done ==="
fi

if ! chk pkgs; then
    log "=== stage install: plasma-mobile package set ==="
    chr /tmp/stage-install.sh
    mark pkgs
    log "=== packages installed ($(du -sh "$R" 2>/dev/null | $BB cut -f1) rootfs) ==="
fi

if ! chk configured; then
    log "=== stage config: radv-xclipse, WirePlumber, PipeWire, QML patches, locale ==="
    chr /tmp/stage-config.sh
    # keep the generated package lock next to the build state
    cp -f "$R/tmp/oneos-build/plasma-mobile-packages.lock" "$B/plasma-mobile-packages.lock" 2>/dev/null || true
    mark configured
    log "=== config done ==="
fi

umount_all

# Final cleanup + resolv.conf managed by NetworkManager at runtime
rm -rf "$R/tmp/"* "$R/tmp/".[!.]* "$R/var/cache/pacman/pkg/"* "$R/var/tmp/"* 2>/dev/null || true
rm -f "$R/etc/resolv.conf"
ln -sf /run/NetworkManager/resolv.conf "$R/etc/resolv.conf"

if ! chk packed; then
    USED_KB=$(du -sk "$R" 2>/dev/null | $BB awk '{print $1}')
    USED_MB=$((USED_KB / 1024))
    SIZE_MB=$((USED_MB + USED_MB / 4 + 1536))
    [ "$SIZE_MB" -lt 10240 ] && SIZE_MB=10240
    # round up to whole MiB
    SIZE_MB=$(( (SIZE_MB + 255) / 256 * 256 ))
    IMG=$B/rootfs.ext4
    rm -f "$IMG"
    log "=== packing ext4: rootfs ${USED_MB} MiB -> image ${SIZE_MB} MiB ==="
    truncate -s "${SIZE_MB}M" "$IMG"
    E2FSPROGS_FAKE_TIME=1764000000 mke2fs -q -F -t ext4 -b 4096 -L pmroot \
        -U 6f6e656f-7370-4d00-8000-000000000001 -d "$R" "$IMG"
    e2fsck -fn "$IMG" > "$B/e2fsck.log" 2>&1 || { log "FATAL: e2fsck failed (see $B/e2fsck.log)"; tail -n 5 "$B/e2fsck.log"; exit 1; }
    mv -f "$IMG" "$STAGE/system.raw"
    chown 0:0 "$STAGE/system.raw"
    chmod 644 "$STAGE/system.raw"
    printf 'plasma-mobile\n' > "$STAGE/rootfs.distro"
    chmod 644 "$STAGE/rootfs.distro"
    log "=== computing sha256 of system.raw ==="
    $BB sha256sum "$STAGE/system.raw" | $BB awk '{print $1}' > "$STAGE/rootfs.id"
    chmod 644 "$STAGE/rootfs.id"
    mark packed
fi

log "=== DONE: system.raw apparent $($BB stat -c %s "$STAGE/system.raw") bytes, on-disk $(du -h "$STAGE/system.raw" | $BB cut -f1), sha256 $($BB cat "$STAGE/rootfs.id") ==="
log "=== battery $(cat /sys/class/power_supply/battery/capacity 2>/dev/null)% / $(cat /sys/class/power_supply/battery/status 2>/dev/null) ==="
