"""The game's name, in one place. Change TITLE and rebuild: every heading, link text and the wordmark follow.
The letters are our own stencil alphabet, on a 100-high grid. Add a letter here if a new name needs it."""
TITLE='Heavy Carat'
G={'A':(66,'M0 24L14 0H29V19H22V52H29V69H22V100H0ZM35 0H52L66 24V100H44V69H35V52H44V19H35Z'),
'B':(62,'M0 0H22V100H0ZM28 0H50L62 12V40L54 49L62 58V88L50 100H28V81H42V59H28V41H42V19H28Z'),
'C':(60,'M12 0H28V19H22V81H28V100H12L0 88V12ZM34 0H48L60 12V34H40V19H34ZM34 81H40V66H60V88L48 100H34Z'),
'E':(58,'M0 0H22V100H0ZM28 0H58V19H28ZM28 41H53V59H28ZM28 81H58V100H28Z'),
'H':(64,'M0 0H22V100H0ZM42 0H64V100H42ZM26 41H38V59H26Z'),
'L':(56,'M0 0H22V100H0ZM28 81H56V100H28Z'),
'N':(66,'M0 0H20V100H0ZM46 0H66V100H46ZM25 4L41 50V96L25 50Z'),
'O':(62,'M12 0H28V19H22V81H28V100H12L0 88V12ZM34 0H50L62 12V88L50 100H34V81H40V19H34Z'),
'R':(63,'M0 0H22V100H0ZM28 0H50L62 12V44L53 55L63 100H41L33 60H28V41H42V19H28Z'),
'S':(60,'M12 0H58V19H21V41H27V59H12L0 47V12ZM33 41H48L60 53V88L48 100H2V81H39V59H33Z'),
'T':(62,'M0 0H62V19H0ZM20 25H42V100H20Z'),
'U':(62,'M0 0H22V81H28V100H12L0 88ZM34 81H40V0H62V88L50 100H34Z'),
'V':(66,'M0 0H22L31 62V100H24ZM44 0H66L42 100H35V62Z'),
'Y':(66,'M0 0H22L31 34V58H20ZM44 0H66L46 58H35V34ZM22 63H44V100H22Z')}
def line(w):
    x=0;o=[]
    for c in w:
        if c not in G:raise SystemExit('No stencil letter for "%s": add it to title.py'%c)
        o.append((x,G[c][1]));x+=G[c][0]+8
    return o,x-8
def wordmark():
    a,b=TITLE.upper().split();(la,wa),(lb,wb)=line(a),line(b);gap=26;gem=66;top=wa+gap+gem;W=max(top,wb)
    # the gem hangs from the first word on its rope, so the name shows what you do
    s='<svg class="wm" viewBox="0 0 %d 214" role="img" aria-label="%s">'%(W,TITLE)
    s+=''.join('<path transform="translate(%d 0)" d="%s"/>'%q for q in la)
    gx=W-gem
    s+='<path class="wl" d="M%d 40H%d"/>'%(wa+4,gx+10)
    s+='<path class="wg" transform="translate(%d 0)" d="M0 36L18 6H48L66 36L33 98Z"/><path class="wf" transform="translate(%d 0)" d="M18 6H48L42 36H24ZM24 36H42L33 98Z"/>'%(gx,gx)
    s+=''.join('<path transform="translate(%d 114)" d="%s"/>'%q for q in lb)+'</svg>'
    return s
