#!/bin/sh
# Runs inside the Arch Linux ARM aarch64 chroot on the Galaxy A57.
# Installs the Plasma Mobile package set from /tmp/oneos-build/PACKAGES.
set -eu
export LC_ALL=C

PKGS=$(tr -d '\r' < /tmp/oneos-build/PACKAGES | grep -v -E '^[[:space:]]*(#|$)' | tr '\n' ' ')
echo "[install] $(printf '%s\n' $PKGS | wc -l) packages"

# shellcheck disable=SC2086
pacman -S --noconfirm --needed $PKGS

setcap -r /usr/bin/kwin_wayland 2>/dev/null || true
# Strip SUID/SGID helpers (Samsung Knox KDP panics if an unprivileged UID runs one) and
# write the O(1) runtime stamp so first boot does not walk the filesystem again.
find /usr/bin /usr/lib /opt -xdev -type f \( -perm -4000 -o -perm -2000 \) -exec chmod a-s {} + 2>/dev/null || true
: > /var/lib/oneos-kdp-nosuid.stamp
echo "[install] done"
