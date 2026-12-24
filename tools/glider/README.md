# GLIDER launch sites (24 December 2026)

13 launch sites in the three free-flight worlds: 6 catapults, 6 aerotows, 1 winch.
`glider/index.html` is built from the overhauled single file (commit 609db4d) plus the parts in `src/`.

Build:

    git show 609db4d:glider/index.html > tools/glider/src/live.html
    python3 tools/glider/src/build.py /tmp/out        # writes /tmp/out/index.html, checks the syntax

| part | what it owns |
|---|---|
| `places.js`, `places_patch.py` | where the sites are, levelled ground, runway surfaces, tree clearing |
| `launch.js` | the launch state machine, HUD, landing and relaunching, scenery cache |
| `winch.js`, `catapult.js`, `tow.js` | one launcher each |
| `dress.js` | hangars, clubhouses, vehicles, people |
| `picker.js` | "where will you launch from?" menu |

Flight School and the daily flight have no launch sites on purpose: their worlds must not change.
Edit the parts, not `glider/index.html`, or the next build will lose the change.

Test: `tester/run.sh <outdir>`. It uses headless Chrome through puppeteer-core; fix the `/home/claude/work` paths first.
Last run: 425 checks passed, 3 failed (a small shader compile at two launches; site scenery grows slightly, then levels off).
Nobody has checked: frame rate on a real phone, or any of the sounds.
