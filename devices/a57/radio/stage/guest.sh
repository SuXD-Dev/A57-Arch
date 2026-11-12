#!/bin/sh
# OneOS Linux (Galaxy A57 SM-A576B): guest-side Wi-Fi through NetworkManager + wpa_supplicant on wlan0.
# Runs as root inside the chroot when /tmp/x400/radio/enable-wifi exists (or /run/x400-radio/enable-wifi).
# `guest.sh stop` stops only the PIDs this script started (never Android's own daemons).
G=${X400_RADIO_G:-/tmp/x400/radio}
RUN=/run/x400-radio
LOG=/tmp/x400-radio.log
log() { echo "$(date +%T) radio: $*" >> "$LOG"; }
on() { [ -f "$G/enable-$1" ] || [ -f "$RUN/enable-$1" ]; }
alive() { [ -f "$RUN/$1.pid" ] && kill -0 "$(cat "$RUN/$1.pid")" 2>/dev/null; }
stop_pid() { [ -f "$RUN/$1.pid" ] && kill "$2" "$(cat "$RUN/$1.pid")" 2>/dev/null; }

if [ "$1" = stop ]; then
  log "stop"
  stop_pid nm -TERM
  sleep 2
  stop_pid wpa -TERM
  [ -f "$RUN/nm.pid" ] && ip addr flush dev wlan0 2>/dev/null
  rm -f "$RUN"/*.pid
  exit 0
fi

mkdir -p "$RUN" && chmod 700 "$RUN"

# Rootfs may be read-only on some images; then give /etc and /var/lib a RAM overlay in /run.
# The A57 direct-RW ext4 keeps these directories writable, so pacman installs persist normally.
rw_overlay() {
  mountpoint -q "$1" && return 0
  touch "$1/.x400w" 2>/dev/null && { rm -f "$1/.x400w"; return 0; }
  mkdir -p "$RUN/ov$1/up" "$RUN/ov$1/work" && mount -t overlay overlay -o "lowerdir=$1,upperdir=$RUN/ov$1/up,workdir=$RUN/ov$1/work" "$1" 2>>"$LOG" || log "overlay on $1 failed"
}
rw_overlay /etc
rw_overlay /var/lib
# Saved keys stay in the session's /run tmpfs, never in the persistent rootfs.
NM_CONN=/run/NetworkManager/system-connections
mkdir -p "$NM_CONN" /var/lib/NetworkManager /run/NetworkManager /run/wpa_supplicant /run/dbus /run/udev/data
chmod 700 "$NM_CONN"
[ -e /etc/resolv.conf ] || ln -sf /run/NetworkManager/resolv.conf /etc/resolv.conf

wait_bus() {
  n=0
  while [ $n -lt 100 ] && ! [ -S /run/dbus/system_bus_socket ]; do n=$((n + 1)); sleep 0.1; done
  [ -S /run/dbus/system_bus_socket ] && return 0
  log "no system bus after 10 s: starting one with the sensors group config"
  dbus-daemon --config-file=/tmp/x400/sensors/system-bus.conf --nofork --nopidfile >> /tmp/sysbus-radio.log 2>&1 &
  sleep 1
  [ -S /run/dbus/system_bus_socket ]
}

if on wifi && alive nm && alive wpa; then
  log "wifi: already running (wpa_supplicant $(cat "$RUN/wpa.pid"), NetworkManager $(cat "$RUN/nm.pid"))"
elif on wifi; then
  log "wifi: enabled"
  wait_bus || { log "wifi: no system bus, giving up"; exit 1; }
  export DBUS_SYSTEM_BUS_ADDRESS=unix:path=/run/dbus/system_bus_socket

  # Wait briefly for host.sh to finish exporting One UI's saved networks and the WLAN route table.
  n=0; while [ $n -lt 50 ] && [ ! -f "$RUN/ready" ]; do n=$((n + 1)); sleep 0.1; done

  WLAN_TABLE=$(tr -d ' \r\n' < "$RUN/wlan_table" 2>/dev/null || true)
  case "$WLAN_TABLE" in ''|*[!0-9]*) WLAN_TABLE=1046 ;; esac

  # No udev daemon runs in the guest: mark wlan0 initialized so NetworkManager manages it.
  idx=$(cat /sys/class/net/wlan0/ifindex 2>/dev/null)
  [ -n "$idx" ] && printf 'I:%s\nE:INTERFACE=wlan0\nG:a57\n' "$(( $(date +%s) * 1000000 ))" > "/run/udev/data/n$idx"

  # Drop Android's stale lease/routes before wpa_supplicant re-associates the interface.
  ip addr flush dev wlan0 2>/dev/null || true
  ip route flush table "$WLAN_TABLE" 2>/dev/null || true
  ip link set wlan0 up 2>/dev/null || true

  for f in "$RUN"/*.nmconnection; do
    [ -f "$f" ] && install -m 600 "$f" "$NM_CONN/"
  done
  sed "s/@WLAN_TABLE@/$WLAN_TABLE/g" "$G/conf/NetworkManager.conf" > /run/NetworkManager/a57.conf
  chmod 644 /run/NetworkManager/a57.conf

  wpa_supplicant -u -O /run/wpa_supplicant >> /tmp/wpa_supplicant.log 2>&1 &
  echo $! > "$RUN/wpa.pid"
  sleep 1
  NetworkManager --no-daemon --config=/run/NetworkManager/a57.conf --config-dir=/nonexistent --pid-file="$RUN/nm-own.pid" >> /tmp/NetworkManager.log 2>&1 &
  echo $! > "$RUN/nm.pid"
  log "wifi: wpa_supplicant $(cat "$RUN/wpa.pid"), NetworkManager $(cat "$RUN/nm.pid") (route-table=$WLAN_TABLE)"
else
  log "wifi: disabled (no enable-wifi flag)"
fi
exit 0
