#!/bin/sh
# usage: ROOT=<dir> shot.sh steps.json   (one Chrome at a time across all agents)
exec flock /tmp/gl.lock timeout 600 node /home/claude/work/tools/play.mjs "$@"
