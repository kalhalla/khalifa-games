#!/bin/bash
# GLIDER launch-site test suite.   run.sh <outdir> [-v] [group ...]     groups: flight picker land robust same cost (default: all)
# SUITE_OUT=<dir> keeps results and sheets there instead (use it for a second run at the same time).
# Prints PASS / FAIL / UNTESTED per check, contact sheets in ./sheets, raw rows in ./out/all.json. Exit 0 all pass, 1 any FAIL, 2 something untested.
T="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$1" 2>/dev/null && pwd)"; shift
[ -f "$ROOT/index.html" ] || { echo "usage: run.sh <outdir with index.html> [-v] [group ...]"; exit 3; }
O="${SUITE_OUT:-$T/out}"; X="$T/sheets"; [ -n "$SUITE_OUT" ] && X="$O/sheets"; mkdir -p "$O" "$X" "$T/cache"
exec 8>"$O/.running"; flock -n 8 || { echo "another run is writing to $O: wait for it, or set SUITE_OUT=<other dir>"; exit 3; }
V=; G=(); for a in "$@"; do [ "$a" = -v ] && V=-v || G+=("$a"); done
if [ ${#G[@]} = 0 ]; then G=(flight picker land robust same cost); rm -f "$O"/*.json "$O"/*.png "$O"/*.log "$X"/*.png; fi
t0=$SECONDS
# work from a copy of the scripts, so editing them never breaks a run in progress
C="$(mktemp -d /tmp/suite.XXXXXX)"; cp "$T"/*.mjs "$T/page.js" "$T/sheets.py" "$C"; ln -s "$T/cache" "$C/cache"; trap 'rm -rf "$C"' EXIT
cp "$C/page.js" "$C/.p.mjs"; node --check "$C/.p.mjs" || { echo "page.js does not parse"; exit 3; }; export SUITE_OUT="$O" SUITE_SHEETS="$X"
one() { rm -f "$O/$1.json"; timeout 600 node "$C/$1.mjs" "$ROOT" >"$O/$1.log" 2>&1 || echo "group $1 stopped early: $(grep -m1 Error "$O/$1.log")"; }
want() { [[ " ${G[*]} " == *" $1 "* ]]; }
pair() { local a=(); for g in "$@"; do want $g && a+=($g); done; [ ${#a[@]} = 0 ] && return; exec 9>/tmp/gl.lock; flock 9; local s=$SECONDS; for g in "${a[@]}"; do one $g 8>&- 9>&- & done; wait; exec 9>&-; echo "[${a[*]}: $((SECONDS-s)) s]"; }
pair flight; pair land robust; pair picker same; pair cost
python3 "$C/sheets.py"; echo; node "$C/report.mjs" $V; r=$?
echo "total $((SECONDS-t0)) s, including any wait for the shared Chrome lock"; exit $r
