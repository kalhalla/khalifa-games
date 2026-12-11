#!/bin/bash
# usage: ./try.sh levels/02_salumi.js [extra test flags, e.g. --view=3,-4]
# Builds a private copy of the game with only that district, plays its solution with the bot,
# and writes screenshots (<id>_start.png, <id>_plan.png, <id>_end.png) to .tmp/<name>/.
set -e
cd "$(dirname "$0")"
f="$1"; shift || true
name=$(basename "$f" .js)
export OUT=".tmp/${TAG:+$TAG-}$name"
node --check "$f"
python3 build.py "$f" > /dev/null
node --check "$OUT/engine.check.mjs"
node test.mjs all --shots --overview --log "$@" || true
echo "screenshots in venice-cat/src/$OUT/"
