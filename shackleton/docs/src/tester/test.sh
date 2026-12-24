#!/bin/bash
# test.sh <site> : every stage on /home/claude/team/site/<site>, one lock per stage so makers can render in between.
# SAVE=0 skips the five save/resume checks. PLAYON=0 checks the restored state but doesn't play on to the end.
# STAGES="full move faults cost pics acts bond actpics" runs only the ones named; the rest are cleared, so they read UNTESTED.
S=$1; H=/home/claude/team/tester; O=/home/claude/team/out_tester; cd $H
[[ "$S" =~ ^[A-Za-z0-9_-]+$ ]] && [ -f "${SITEDIR:=/home/claude/team/site}/$S/shackleton/index.html" ] || { echo "no such site: $S"; exit 2; }
export SITEDIR   # where the sites are; only the self-test changes it
mkdir -p "$O/$S/full"
# clear this site's old results, so a stage that doesn't run can't show yesterday's answer
rm -f "${O:?}"/"${S:?}"/*.json "${O:?}"/"${S:?}"/full/storage_*.json "${O:?}"/"${S:?}".txt "${O:?}"/"${S:?}".json
: > "$O/$S/log.txt"
ST=" ${STAGES:-move faults cost pics acts bond actpics full} "
go() { local t=$SECONDS; flock /tmp/team.lock timeout ${LIM:-600} node "$@" >> "$O/$S/log.txt" 2>&1; local r=$?; echo "$(basename $1 .js) ${*:3} : $([ $r = 0 ] && echo ran || echo "DID NOT FINISH (exit $r)"), $((SECONDS-t)) s including the queue"; }
for s in move faults cost pics acts bond actpics; do [[ $ST == *" $s "* ]] && go $H/$s.js $S; done
if [[ $ST == *" full "* ]]; then go $H/full.js $S main
  [ "$SAVE" != 0 ] && for c in rescued stabilised brace flyer ice; do [ -f "$O/$S/full/storage_$c.json" ] && go $H/full.js $S resume $c; done; fi
node report.js $S
