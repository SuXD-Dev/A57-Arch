#!/system/bin/sh
# OneOS Linux (Galaxy A57 SM-A576B): runs on the Android side as root in the session mount namespace.
# Exports One UI's saved Wi-Fi networks into NetworkManager keyfiles under the guest's /run/x400-radio
# (tmpfs; never prints a key) and detects Android netd's routing table ID for wlan0 (1046 on the A57).
# With enable-cellular: copies One UI's telephony.db for APN seeding and starts the oneos_ril bridge.
STORE=${X400_RADIO_STORE:-/data/misc/apexdata/com.android.wifi/WifiConfigStore.xml}
OUT=${X400_RADIO_OUT:-/data/local/tmp/oneos/rootfs/run/x400-radio}
BB=""
for c in /data/adb/ksu/bin/busybox /data/adb/ap/bin/busybox /data/adb/magisk/busybox; do
    [ -x "$c" ] && { BB=$c; break; }
done
[ -n "$BB" ] || { echo "radio host.sh: no busybox"; exit 1; }
DIR=$(cd "$(dirname "$0")" && pwd)
umask 077
mkdir -p "$OUT"
rm -f "$OUT"/*.nmconnection "$OUT"/ready "$OUT"/.records "$OUT"/wlan_table
mkdir -p "$OUT" && chmod 700 "$OUT" || { echo "radio host.sh: cannot create $OUT"; exit 1; }

# Match the kernel table netd uses for wlan0 so the guest's unmarked sockets (rule 31000) resolve through it.
WLAN_TABLE=$($BB awk '$2 == "wlan0" { print $1; exit }' /data/misc/net/rt_tables 2>/dev/null)
case "$WLAN_TABLE" in
    ''|*[!0-9]*) WLAN_TABLE=1046 ;;
esac
printf '%s\n' "$WLAN_TABLE" > "$OUT/wlan_table"
echo "radio host.sh: wlan0 route-table=$WLAN_TABLE"

n=0
SEP=$(printf '\001')
if [ -r "$STORE" ]; then
    # One record per <Network>: ssid, psk (quoted passphrase or 64 hex), security types, most-recent flag, hidden flag.
    $BB awk -v SEP="$SEP" '
    function unq(s) { gsub(/&quot;/, "\"", s); gsub(/&apos;/, "\047", s); gsub(/&lt;/, "<", s); gsub(/&gt;/, ">", s); gsub(/&amp;/, "\\&", s); return s }
    /<Network>/ { inn = 1; ssid = ""; psk = ""; types = ""; recent = 0; hidden = 0; next }
    inn && /name="SSID"/ { s = $0; sub(/^[^>]*>/, "", s); sub(/<.*/, "", s); ssid = unq(s) }
    inn && /name="PreSharedKey"/ { s = $0; sub(/^[^>]*>/, "", s); sub(/<.*/, "", s); psk = unq(s) }
    inn && /name="SecurityType"/ { s = $0; sub(/.*value="/, "", s); sub(/".*/, "", s); types = types " " s }
    inn && /name="IsMostRecentlyConnected" value="true"/ { recent = 1 }
    inn && /name="HiddenSSID" value="true"/ { hidden = 1 }
    /<\/Network>/ { inn = 0; print ssid SEP psk SEP types SEP recent SEP hidden }
    ' "$STORE" > "$OUT/.records" 2>/dev/null
    while IFS="$SEP" read -r ssid psk types recent hidden; do
        [ -n "$ssid" ] || continue
        case "$ssid" in \"*\") ssid=${ssid#\"}; ssid=${ssid%\"} ;; *) echo "radio host.sh: skipping a network with a hex SSID"; continue ;; esac
        case "$types" in
            *" 2"*) km=wpa-psk ;;
            *" 4"*) km=sae ;;
            *" 0"*) km=none ;;
            *) echo "radio host.sh: skipping a network of an unsupported type (types:$types)"; continue ;;
        esac
        if [ "$km" != none ]; then
            case "$psk" in
                \"*\") psk=${psk#\"}; psk=${psk%\"} ;;
                *) [ ${#psk} -eq 64 ] || { echo "radio host.sh: no usable key for one network"; continue; } ;;
            esac
            [ ${#psk} -ge 8 ] || { echo "radio host.sh: key too short for one network"; continue; }
        fi
        n=$((n + 1))
        id=$(printf '%s' "$ssid" | $BB md5sum | $BB cut -c1-32)
        uuid=$(printf '%s' "$id" | $BB sed 's/^\(........\)\(....\)\(....\)\(....\)\(............\).*/\1-\2-\3-\4-\5/')
        esc() { printf '%s' "$1" | $BB sed 's/\\/\\\\/g'; }
        f="$OUT/x400-android-$n.nmconnection"
        {
            echo "[connection]"
            printf '%s\n' "id=$(esc "$ssid")"
            echo "uuid=$uuid"
            echo "type=wifi"
            echo "interface-name=wlan0"
            echo "autoconnect=true"
            [ "$recent" = 1 ] && echo "autoconnect-priority=10"
            echo
            echo "[wifi]"
            echo "mode=infrastructure"
            printf '%s\n' "ssid=$(esc "$ssid")"
            [ "$hidden" = 1 ] && echo "hidden=true"
            if [ "$km" != none ]; then
                echo
                echo "[wifi-security]"
                echo "key-mgmt=$km"
                printf '%s\n' "psk=$(esc "$psk")"
            fi
            echo
            echo "[ipv4]"
            echo "method=auto"
            echo "route-table=$WLAN_TABLE"
            echo
            echo "[ipv6]"
            echo "method=auto"
            echo "route-table=$WLAN_TABLE"
        } > "$f"
        chmod 600 "$f"
        echo "radio host.sh: wrote $(basename "$f") (security $km)"
    done < "$OUT/.records"
    rm -f "$OUT/.records"
else
    echo "radio host.sh: $STORE not readable"
fi
echo "radio host.sh: $n connection(s) in $OUT"

# Cellular AIDL V3 RIL bridge (android.hardware.radio.* -> $OUT/ril.sock), used by oneos-mm in the guest.
if { [ -f "$DIR/enable-cellular" ] || [ -f "$OUT/enable-cellular" ]; } && [ -x "$DIR/oneos_ril" ]; then
    rm -f "$OUT/ril.sock" "$OUT/ril.host.pid" "$OUT/telephony.db" "$OUT/sim-meta.txt"
    TDB=/data/user_de/0/com.android.providers.telephony/databases/telephony.db
    if [ -r "$TDB" ]; then
        cp "$TDB" "$OUT/telephony.db" && chmod 600 "$OUT/telephony.db"
        echo "radio host.sh: copied telephony.db for APN auto-seeding"
    fi
    # Samsung RILD's LoadSimOperator() reads gsm.sim.operator.numeric during IMS PDN setup;
    # if empty after a quick switch from One UI, pre-seed it from gsm.operator.numeric before oneos_ril starts.
    cur_sim_op=$(getprop gsm.sim.operator.numeric 2>/dev/null | tr -d '\r\n' || true)
    if [ -z "$cur_sim_op" ] || [ "$cur_sim_op" = "," ]; then
        net_op=$(getprop gsm.operator.numeric 2>/dev/null | tr -d '\r\n' || true)
        if [ -n "$net_op" ] && [ "$net_op" != "," ]; then
            setprop gsm.sim.operator.numeric "$net_op" 2>/dev/null || true
            echo "radio host.sh: pre-seeded gsm.sim.operator.numeric=$net_op"
        fi
    fi
    "$DIR/oneos_ril" --socket "$OUT/ril.sock" --pidfile "$OUT/ril.host.pid" </dev/null > "$OUT/ril-host.log" 2>&1 &
    RILPID=$!
    echo "$RILPID" > "$OUT/ril.host.pid"
    chmod 600 "$OUT/ril.host.pid"
    echo "radio host.sh: oneos_ril started ($RILPID) on $OUT/ril.sock"
fi

# Tell the guest that the radio temporary files are in place (keys, wlan_table, telephony.db, ril.sock).
: > "$OUT/ready"
