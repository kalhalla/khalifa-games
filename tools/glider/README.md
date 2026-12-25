# GLIDER source (25 December 2026)

`src/00-head.html` to `src/27-picker.html`, joined in name order, make the whole game.
`src/thumbs` are the menu pictures. Edit these parts, not `glider/index.html`, or the next build will lose the change.

    python3 tools/glider/build.py /tmp/out        # writes /tmp/out/index.html, checks the syntax
    cp /tmp/out/index.html glider/index.html      # then commit; every push to main goes live

This replaces the patch parts used up to commit d23e787, which are still in git history.

Flight School and the daily flight have no launch sites on purpose: their worlds must not change.

Test: `tester/run.sh <outdir>`. It uses headless Chrome through puppeteer-core; fix the `/home/claude/work` paths first.
The comparison with an earlier version needs a stored baseline in `tester/cache`, which is not kept in git.
Last full run: 55 failures. 52 are scenery limits set for the look before this pass, which the denser woods exceed.
The other 3 are old: a small shader compile at two launches (Ellenau, Skarnish), and Highland site scenery that grows slightly.
Nobody has checked any of the sounds.
