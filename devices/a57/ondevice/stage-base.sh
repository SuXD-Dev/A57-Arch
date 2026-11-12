#!/bin/sh
# Runs inside the Arch Linux ARM aarch64 chroot on the Galaxy A57 (native build, no qemu).
# Mirrors the base step of linux/distros/plasma-mobile/build-rootfs.sh.
set -eu
export LC_ALL=C

echo "[base] pacman-key --init"
pacman-key --init
echo "[base] pacman-key --populate archlinuxarm"
pacman-key --populate archlinuxarm

# Pacman inside an Android chroot cannot use fsuid sandbox or check disk space on the host fs
sed -i 's/^CheckSpace/#CheckSpace/' /etc/pacman.conf
grep -q '^DisableSandbox' /etc/pacman.conf || sed -i '/^\[options\]/a DisableSandbox' /etc/pacman.conf

echo "[base] removing kernel/firmware packages not usable inside Android"
for p in $(pacman -Qq | grep -E '^(linux-aarch64|linux-firmware)' || true); do
    pacman -Rdd --noconfirm "$p" || true
done

echo "[base] pacman -Syu --noconfirm"
pacman -Syu --noconfirm
echo "[base] done"
