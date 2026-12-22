#!/bin/bash
# test.sh <agent> [probe look cost] : runs every check on http://localhost:8130/<agent>/ and writes report-<agent>.md. Each stage waits its own turn at the render lock.
who=$1; shift; st=${*:-probe look cost}; cd /home/claude/team/tester; mkdir -p out; [ -f /home/claude/team/$who/index.html ] || { echo "no build called $who: run build.py first"; exit 1; }
curl -s -o /dev/null http://localhost:8130/base.html || (cd ../rig && nohup node serve.js >/dev/null 2>&1 &) ; sleep .5
export URL=http://localhost:8130/$who/; [ $who = all_base ] && export URL=http://localhost:8130/tester/baseline/ # the baseline is a kept copy, so later builds cannot change it
bad=0; for s in $st; do rm -f out/$s-$who.json; case $s in probe) a=out/probe-$who.json;; *) a=$who;; esac
  flock -w 1800 /tmp/render.lock timeout 900 node $s.js $a 2>&1 | grep -v "proxy\|accounts.google\|claude.ai in a web\|README\|If a host\|Allowed domains\|^  robot"; [ ${PIPESTATUS[0]} = 0 ] || { echo "STAGE FAILED: $s"; bad=1; }; done
node report.js $who || bad=1; exit $bad
