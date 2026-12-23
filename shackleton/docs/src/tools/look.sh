#!/bin/bash
# look.sh <who> OUT.jpg WxH spec... : one render at a time across the whole team
exec flock /tmp/team.lock timeout 540 node /home/claude/team/look.js "$@"
