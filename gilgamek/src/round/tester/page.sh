#!/bin/bash
# The judge, part two: the page in a browser.   round/tester/page.sh <copy folder> <out folder> [stage ...]
# stages: places blasts screens hidden (default: all). Builds the copy in the out folder, so the copy itself is not touched.
# One browser at a time for the whole team: each stage takes the lock on its own, so others can get in between.
# Nothing is ever deleted: a stage's old result is overwritten first, so it can't be mistaken for a new one.
[ $# -ge 2 ] || { echo "page.sh <copy folder> <out folder> [stage ...]";exit 2; }
d="$(cd "$(dirname "$0")" && pwd)";copy="$(cd "$1" && pwd)" || exit 2;mkdir -p "$2/build/dist" "$2/shots";out="$(cd "$2" && pwd)";shift 2
stages="${*:-places blasts screens hidden}"
for f in src assets build.mjs THREE-LICENSE.txt node_modules package.json;do ln -sfn "$copy/$f" "$out/build/$f";done
for s in places blasts screens hidden;do echo '{}' >"$out/$s.json";done
echo stale >"$out/build/dist/duel.html"
if ! (cd "$out/build" && for f in src/duel/*.mjs;do node --check "$f"||exit 1;done && node build.mjs duel) >"$out/build.log" 2>&1;then echo "BREAKS THE GAME";echo "  - it does not build:";head -20 "$out/build.log";echo "Everything else: UNTESTED";exit 1;fi
for s in $stages;do
 if [ "$s" = hidden ];then timeout 300 node "$d/hidden.mjs" "$copy" "$out" >"$out/$s.log" 2>&1
 else flock /tmp/mars-render.lock timeout "${STAGE_LIMIT:-840}" node "$d/page.mjs" "$copy" "$out" "$s" >"$out/$s.log" 2>&1;fi
 echo "$s: finished with code $?" >&2
done
node "$d/report.mjs" "$copy" "$out"
