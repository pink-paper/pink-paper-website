#!/usr/bin/env bash
# Veröffentlicht pink-paper.de mit einem Befehl auf netcup.
#
#   tools/deploy.sh            bauen, prüfen, Änderungen zeigen, nach Rückfrage httpdocs sichern und ersetzen
#   tools/deploy.sh --dry-run  nur bauen, prüfen und anzeigen, was sich ändern würde
#
# Einmalig einrichten: tools/deploy.local.example nach tools/deploy.local kopieren und ausfüllen.
# Zugang über SSH-Schlüssel; im Repository stehen keine Zugangsdaten.
# Benötigt nur ssh, tar und sha256sum (auf beiden Seiten) sowie python3 lokal.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CONFIG="$ROOT/tools/deploy.local"
DRY_RUN=0
[[ "${1:-}" == "--dry-run" ]] && DRY_RUN=1

[[ -f "$CONFIG" ]] || { echo "Fehlt: tools/deploy.local – bitte aus tools/deploy.local.example anlegen." >&2; exit 1; }
# shellcheck source=/dev/null
source "$CONFIG"
: "${DEPLOY_USER:?DEPLOY_USER fehlt in tools/deploy.local}"
: "${DEPLOY_HOST:?DEPLOY_HOST fehlt in tools/deploy.local}"
: "${DEPLOY_PATH:?DEPLOY_PATH fehlt in tools/deploy.local}"
DEPLOY_SSH="${DEPLOY_SSH:-ssh}"
BACKUP_DIR="${BACKUP_DIR:-$HOME/pink-paper-backups}"
TARGET="$DEPLOY_USER@$DEPLOY_HOST"
PARENT="$(dirname "$DEPLOY_PATH")"
NAME="$(basename "$DEPLOY_PATH")"
KEEP=(.well-known cgi-bin)   # werden beim Vergleich ausgeblendet; angefasst werden ohnehin nur eigene Einträge

remote() { $DEPLOY_SSH "$TARGET" "$@"; }

cd "$ROOT"
BRANCH="$(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo '?')"
COMMIT="$(git rev-parse --short HEAD 2>/dev/null || echo '?')"
DIRTY=""
{ git diff --quiet && git diff --cached --quiet; } 2>/dev/null || DIRTY="  ACHTUNG: nicht committete Änderungen!"
echo "Stand: Branch $BRANCH, Commit $COMMIT$DIRTY"

# 1. Bauen und prüfen
BUILD="$(mktemp -d)"
trap 'rm -rf "$BUILD"' EXIT
python3 -I tools/prepare_upload.py --output "$BUILD/site" >/dev/null
python3 -I tools/check_site.py "$BUILD/site"
find "$BUILD/site" -type d -exec chmod 755 {} + && find "$BUILD/site" -type f -exec chmod 644 {} +
# Nur diese obersten Einträge gehören zur Website; alles andere in httpdocs (z. B. Testordner anderer Koordinatoren) bleibt unberührt.
mapfile -t OWN < <(cd "$BUILD/site" && find . -mindepth 1 -maxdepth 1 -printf '%f\n' | sort)

# 2. Unterschiede zum Server bestimmen (verändert nichts)
EXCL=""; for k in "${KEEP[@]}"; do EXCL="$EXCL ! -path './$k/*'"; done
remote "cd '$DEPLOY_PATH' && find . -type f $EXCL -exec sha256sum {} + 2>/dev/null || true" | sort -k2 > "$BUILD/remote.txt"
(cd "$BUILD/site" && find . -type f -exec sha256sum {} + | sort -k2) > "$BUILD/local.txt"
python3 -I - "$BUILD/local.txt" "$BUILD/remote.txt" "${OWN[@]}" > "$BUILD/changes.txt" <<'PY'
import sys
own = set(sys.argv[3:])
def load(p):
    d = {}
    for line in open(p, encoding='utf-8', errors='replace'):
        h, _, f = line.rstrip('\n').partition('  ')
        if f: d[f[2:] if f.startswith('./') else f] = h
    return d
loc, rem = load(sys.argv[1]), load(sys.argv[2])
foreign = sorted({f.split('/')[0] for f in rem if f.split('/')[0] not in own})
rem = {f: h for f, h in rem.items() if f.split('/')[0] in own}
for f in sorted(set(loc) | set(rem)):
    if f not in rem: print('  neu       ', f)
    elif f not in loc: print('  löschen   ', f)
    elif loc[f] != rem[f]: print('  geändert  ', f)
for f in foreign: print('  #fremd, bleibt', f + ('/' if '.' not in f else ''))
PY
grep -v '^  #fremd' "$BUILD/changes.txt" > "$BUILD/real.txt" || true
echo
echo "Änderungen auf $DEPLOY_HOST:$DEPLOY_PATH"
sed 's/^  #fremd, bleibt/  fremd, bleibt/' "$BUILD/changes.txt"
if [[ ! -s "$BUILD/real.txt" ]]; then echo "  keine – die Website ist schon auf diesem Stand."; exit 0; fi
[[ $DRY_RUN -eq 1 ]] && { echo; echo "Probelauf: nichts verändert."; exit 0; }

echo
read -r -p "Jetzt httpdocs sichern und ersetzen? [ja/nein] " ANSWER
[[ "$ANSWER" == "ja" ]] || { echo "Abgebrochen, nichts verändert."; exit 0; }

# 3. Sicherung von httpdocs auf diesen Rechner
mkdir -p "$BACKUP_DIR"
BACKUP="$BACKUP_DIR/httpdocs-$(date +%Y-%m-%d-%H%M%S).tar.gz"
remote "tar -czf - -C '$DEPLOY_PATH' ." > "$BACKUP"
tar -tzf "$BACKUP" >/dev/null 2>&1 || { echo "Sicherung unlesbar – abgebrochen, nichts verändert." >&2; exit 1; }
echo "Sicherung: $BACKUP"

# 4. Neue Fassung neben httpdocs entpacken, dann in einem Schritt austauschen
DELNAMES=""; for k in "${OWN[@]}"; do DELNAMES="$DELNAMES '$k'"; done
tar -czf - -C "$BUILD/site" . | remote "set -e
cd '$PARENT'
rm -rf .pp-deploy-new && mkdir .pp-deploy-new
tar -xzf - -C .pp-deploy-new
cd '$NAME'
rm -rf -- $DELNAMES
cd ..
(cd .pp-deploy-new && tar -cf - .) | (cd '$NAME' && tar -xf -)
rm -rf .pp-deploy-new"

# 5. Kontrolle
LEFT="$(remote "cd '$DEPLOY_PATH' && find $DELNAMES -type f -exec sha256sum {} + | sed 's|  |  ./|' | sort -k2" | diff - "$BUILD/local.txt" || true)"
if [[ -n "$LEFT" ]]; then echo "WARNUNG: Server weicht nach dem Upload ab:"; echo "$LEFT"; exit 1; fi
echo "Fertig: Commit $COMMIT ist auf https://pink-paper.de/ veröffentlicht. Sicherung: $BACKUP"
