#!/bin/sh
# Runs inside the Arch Linux ARM aarch64 chroot on the Galaxy A57.
# Mirrors the config steps of linux/distros/plasma-mobile/build-rootfs.sh + radv-xclipse install.
set -eu
export LC_ALL=C
S=/tmp/oneos-build

# --- radv-xclipse (Samsung Xclipse 550/530, glibc Mesa 27 RADV ICD for /dev/dri/renderD128) ---
echo "[config] installing radv-xclipse"
mkdir -p /usr/lib/xclipse /usr/share/vulkan/icd.d /usr/share/licenses/radv-xclipse
install -m 644 "$S/radv/libvulkan_radeon.so" /usr/lib/xclipse/libvulkan_radeon.so
install -m 644 "$S/radv/radeon_xclipse_icd.aarch64.json" /usr/share/vulkan/icd.d/radeon_xclipse_icd.aarch64.json
if [ -f "$S/radv/NOTICE.txt" ]; then install -m 644 "$S/radv/NOTICE.txt" /usr/share/licenses/radv-xclipse/NOTICE.txt; fi
if [ -f "$S/radv/README.txt" ]; then install -m 644 "$S/radv/README.txt" /usr/share/licenses/radv-xclipse/README.txt; fi

# --- WirePlumber confs, pacman hooks, kwin on-screen keyboard ---
mkdir -p /etc/wireplumber/wireplumber.conf.d /etc/xdg /etc/pacman.d/hooks
for f in "$S"/image-conf/*.conf; do
    if [ -f "$f" ]; then cp -f "$f" /etc/wireplumber/wireplumber.conf.d/; fi
done
for f in "$S"/hooks/*.hook; do
    if [ -f "$f" ]; then cp -f "$f" /etc/pacman.d/hooks/; fi
done
if [ -f "$S/kwinrc-keyboard" ]; then
    KD=""
    for cand in /usr/share/applications/org.kde.plasma.keyboard.desktop \
                /usr/share/applications/com.github.maliit.keyboard.desktop; do
        [ -f "$cand" ] && { KD=$cand; break; }
    done
    if [ -n "$KD" ]; then
        tr -d '\r' < "$S/kwinrc-keyboard" | grep -v '^#' | sed "s|^InputMethod=.*|InputMethod=$KD|" > /etc/xdg/kwinrc
    else
        echo "[config] WARNING: no on-screen keyboard desktop file found"
    fi
fi

# --- PipeWire: disable module.rt so RLIMIT_RTTIME=0 never SIGKILLs PipeWire clients on GKI ---
for d in client.conf.d client-rt.conf.d pipewire.conf.d pipewire-pulse.conf.d minimal.conf.d filter-chain.conf.d; do
    mkdir -p "/etc/pipewire/$d"
    printf '%s\n' \
        '# OneOS Linux: disable module.rt so xdg-desktop-portal RTTimeUSecMax=0 never sets RLIMIT_RTTIME=0' \
        'context.properties = {' \
        '    module.rt = false' \
        '}' > "/etc/pipewire/$d/99-oneos-no-rt-rlimit.conf"
    chmod 644 "/etc/pipewire/$d/99-oneos-no-rt-rlimit.conf"
done

# --- Versioned Plasma Mobile QML fixes (needs python3 from the package set) ---
echo "[config] applying QML patches"
sh "$S/qml/apply-qml-patches.sh" --root / --sensors-dir ""

# --- Locale & hostname ---
sed -i 's/^# *en_US.UTF-8 UTF-8/en_US.UTF-8 UTF-8/' /etc/locale.gen
printf 'LANG=en_US.UTF-8\n' > /etc/locale.conf
printf 'plasma-mobile\n' > /etc/hostname
locale-gen

# --- Package lock ---
pacman -Q > "$S/plasma-mobile-packages.lock"

# --- Clean caches ---
rm -rf /var/cache/pacman/pkg/* /var/tmp/* 2>/dev/null || true
: > /var/lib/oneos-configured.stamp
echo "[config] done"
