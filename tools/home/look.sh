#!/bin/bash
# one render at a time, so agents do not starve each other
exec flock /tmp/home-render.lock timeout 400 node "$(dirname "$0")/look.mjs" "$@"
