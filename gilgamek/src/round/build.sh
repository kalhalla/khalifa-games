#!/bin/bash
# build only the duel page of this copy
cd "$(dirname "$0")/.." && for f in src/duel/*.mjs; do node --check "$f" || exit 1; done && node build.mjs duel
