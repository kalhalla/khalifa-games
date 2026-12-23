#!/bin/bash
# Proves the tester works: the same game twice should show no differences, and a copy with planted faults (sites/mut) should show every one.
export SITEDIR=/home/claude/team/tester/sites; H=/home/claude/team/tester
STAGES="move faults cost pics" $H/test.sh base2 >/dev/null; SAVE=0 $H/test.sh mut >/dev/null
$H/compare.sh base base2; echo; echo =======; $H/compare.sh base mut
