#!/bin/bash
# queue: one render at a time across every copy of the game
d="$(cd "$(dirname "$0")" && pwd)"; exec flock /tmp/mars-render.lock timeout 900 node "$d/shot.mjs" "$@"
