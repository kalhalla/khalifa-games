#!/bin/bash
# compare.sh <before> <after> : only the differences
exec node /home/claude/team/tester/compare.js "$1" "$2"
