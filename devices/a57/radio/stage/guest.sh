#!/bin/sh
# OneOS Linux (Galaxy A57 SM-A576B): guest-side Wi-Fi + mobile data through NetworkManager.
# Wi-Fi: wpa_supplicant on wlan0. Cellular: oneos-mm (fake ModemManager1) talking to the
# Android-side oneos_ril bridge on /run/x400-radio/ril.sock, with APNs seeded from One UI's
# telephony.db (Claro etc.). Runs as root inside the chroot; `guest.sh stop` stops only the
# PIDs this script started (never Android's own daemons).
G=${X400_RADIO_G:-/tmp/x400/radio}
RUN=/run/x400-radio
LOG=/tmp/x400-radio.log
log() { echo "$(date +%T) radio: $*" >> "$LOG"; }
on() { [ -f "$G/enable-$1" ] || [ -f "$RUN/enable-$1" ]; }
alive() { [ -f "$RUN/$1.pid" ] && kill -0 "$(cat "$RUN/$1.pid")" 2>/dev/null; }
stop_pid() { [ -f "$RUN/$1.pid" ] && kill "$2" "$(cat "$RUN/$1.pid")" 2>/dev/null; }

if [ "$1" = stop ]; then
  log "stop"
  # NetworkManager first: on SIGTERM it tears its connections down (oneos-mm DATA_DOWN).
  stop_pid nm -TERM
  n=0; while [ $n -lt 30 ] && alive nm; do n=$((n + 1)); sleep 0.1; done
  stop_pid mm -TERM
  n=0; while [ $n -lt 30 ] && alive mm; do n=$((n + 1)); sleep 0.1; done
  stop_pid wpa -TERM
  [ -f "$RUN/nm.pid" ] && ip addr flush dev wlan0 2>/dev/null
  for d in /sys/class/net/rmnet*; do [ -e "$d" ] && ip addr flush dev "$(basename "$d")" 2>/dev/null; done
  # Only the guest's own PID files: ril.host.pid belongs to the Android side (host stop.sh).
  rm -f "$RUN"/nm.pid "$RUN"/wpa.pid "$RUN"/mm.pid "$RUN"/volted.pid "$RUN/sim-meta.txt"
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
# Saved Wi-Fi keys and seeded APNs stay in the session's /run tmpfs, never in the persistent rootfs.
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

want_wifi=0; on wifi && want_wifi=1
want_cell=0; on cellular && want_cell=1
if [ "$want_wifi" = 0 ] && [ "$want_cell" = 0 ]; then
  log "radio: disabled (no enable-wifi/enable-cellular flag)"
  exit 0
fi

wifi_ok=0; { [ "$want_wifi" = 0 ] || { alive nm && alive wpa; }; } && wifi_ok=1
cell_ok=0; { [ "$want_cell" = 0 ] || alive mm; } && cell_ok=1
if [ "$wifi_ok" = 1 ] && [ "$cell_ok" = 1 ] && alive nm; then
  log "radio: already running (NetworkManager $(cat "$RUN/nm.pid")$( [ "$want_wifi" = 1 ] && echo ", wpa_supplicant $(cat "$RUN/wpa.pid")" )$( [ "$want_cell" = 1 ] && echo ", oneos-mm $(cat "$RUN/mm.pid")" ))"
  exit 0
fi

log "radio: enabled (wifi=$want_wifi cellular=$want_cell)"
wait_bus || { log "radio: no system bus, giving up"; exit 1; }
export DBUS_SYSTEM_BUS_ADDRESS=unix:path=/run/dbus/system_bus_socket

# host.sh writes $RUN/ready when it has exported One UI's saved Wi-Fi networks and the WLAN
# route table, copied telephony.db and launched oneos_ril for the cellular bridge.
n=0; while [ $n -lt 50 ] && [ ! -f "$RUN/ready" ]; do n=$((n + 1)); sleep 0.1; done

WLAN_TABLE=$(tr -d ' \r\n' < "$RUN/wlan_table" 2>/dev/null || true)
case "$WLAN_TABLE" in ''|*[!0-9]*) WLAN_TABLE=1046 ;; esac

if [ "$want_wifi" = 1 ]; then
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
fi

# Cellular: seed the SIM's APN into a NetworkManager keyfile, then start the fake
# ModemManager1 (oneos-mm) that talks to the Android-side oneos_ril bridge.
if [ "$want_cell" = 1 ] && ! alive mm; then
  n=0; while [ $n -lt 20 ] && [ ! -f "$RUN/telephony.db" ] && [ ! -S "$RUN/ril.sock" ]; do n=$((n + 1)); sleep 0.1; done
  if [ -f "$G/seed-cellular-apns.py" ] && command -v python3 >/dev/null 2>&1; then
    python3 "$G/seed-cellular-apns.py" "$WLAN_TABLE" >> "$LOG" 2>&1 || log "cellular: APN seeding failed"
  fi
  n=0; while [ $n -lt 150 ] && [ ! -S "$RUN/ril.sock" ]; do n=$((n + 1)); sleep 0.1; done
  if [ -S "$RUN/ril.sock" ] && [ -x "$G/oneos-mm" ]; then
    "$G/oneos-mm" --socket "$RUN/ril.sock" --volte-socket "$RUN/volte.sock" </dev/null >> /tmp/oneos-mm.log 2>&1 &
    echo $! > "$RUN/mm.pid"
    sleep 0.8
    log "cellular: oneos-mm $(cat "$RUN/mm.pid") on $RUN/ril.sock"
  else
    log "cellular: $RUN/ril.sock or $G/oneos-mm missing (host oneos_ril not running?)"
  fi
fi

sed "s/@WLAN_TABLE@/$WLAN_TABLE/g" "$G/conf/NetworkManager.conf" > /run/NetworkManager/a57.conf
chmod 644 /run/NetworkManager/a57.conf

if [ "$want_wifi" = 1 ] && ! alive wpa; then
  wpa_supplicant -u -O /run/wpa_supplicant >> /tmp/wpa_supplicant.log 2>&1 &
  echo $! > "$RUN/wpa.pid"
  sleep 1
fi
if ! alive nm; then
  NetworkManager --no-daemon --config=/run/NetworkManager/a57.conf --config-dir=/nonexistent --pid-file="$RUN/nm-own.pid" >> /tmp/NetworkManager.log 2>&1 &
  echo $! > "$RUN/nm.pid"
fi
log "radio: NetworkManager $(cat "$RUN/nm.pid") (route-table=$WLAN_TABLE)$( [ "$want_wifi" = 1 ] && echo ", wpa_supplicant $(cat "$RUN/wpa.pid")" )$( [ -f "$RUN/mm.pid" ] && echo ", oneos-mm $(cat "$RUN/mm.pid")" )"
exit 0
