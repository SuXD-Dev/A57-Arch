#!/system/bin/sh
# OneOS Linux (Galaxy A57 SM-A576B): runs on the Android side during return to One UI.
# Stops oneos_ril cleanly via SIGTERM (it deactivates any Linux-owned data CIDs) and removes
# the session's temporary RIL files.
OUT=${X400_RADIO_OUT:-/data/local/tmp/oneos/rootfs/run/x400-radio}
PIDF="$OUT/ril.host.pid"
if [ -f "$PIDF" ]; then
    P=$(cat "$PIDF" 2>/dev/null || true)
    if [ -n "$P" ] && kill -0 "$P" 2>/dev/null; then
        kill -TERM "$P" 2>/dev/null || true
        n=0
        while [ $n -lt 50 ] && kill -0 "$P" 2>/dev/null; do
            n=$((n + 1)); sleep 0.1
        done
        kill -KILL "$P" 2>/dev/null || true
    fi
fi
rm -f "$PIDF" "$OUT/ril.sock" "$OUT/telephony.db" "$OUT/sim-meta.txt"
echo "radio stop.sh: oneos_ril stopped"
