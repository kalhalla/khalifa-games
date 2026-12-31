"""The track pieces the live game and the race page share: spines, esses, drop-offs and tunnels. r is the caller's checked replace."""
import pathlib
HERE = pathlib.Path(__file__).resolve().parent
def apply(r, start):
    r(start, (HERE/'track.js').read_text()+start)
    r("gaps:[], drops:[],", "gaps:[], drops:[], tunnels:[], decks:[],")
    r("prow:{ w:ridgeW+.9, E:ridgeW+1.8,", "prow:{ w:ridgeW*.75, E:ridgeW*.75+.7,")
    r("const ridge = n => bends(n, .2+hard*.35, i => i%2 ? -.17 : -.03, 9, 22, 'ridge');", "const ridge = n => { bends(n-1, .2+hard*.35, i => i%2 ? -.17 : -.03, 9, 22, 'ridge'); spine(R(46,64)); };")
    r("  for (let i = pool.length-1; i > 0; i--) {", "  pool.length = 0; pool.push('canyon', 'esses', 'ledges', 'tunnel~', 'tunnel', pick(['ridge', 'ridge', extra[0], extra[1]]));\n  for (let i = pool.length-1; i > 0; i--) {")
    r("  pool.forEach((p, i) => {", "  { const i = pool.indexOf('tunnel'), j = pool.indexOf('tunnel~'); if (Math.abs(i-j) === 1) { const q = Math.max(i,j), k = (q+2)%6; [pool[q], pool[k]] = [pool[k], pool[q]]; } }      // never one tunnel straight after another\n  pool.forEach((p, i) => {")
    r("else if (i < pool.length-1) bends(1+(rnd()*2|0), .5+hard, -R(.05,.1));", "else if (i < pool.length-1) bends(1, .46+hard, -R(.05,.1), 30, 58);")
    r("  bends(1, .45+hard, -.06);\n", "")
    r("else if (p === 'chute') chute();", "else if (p === 'chute') chute(); else if (p === 'esses') esses(3+(rnd()*2|0)); else if (p === 'ledges') ledges(); else if (p[0] === 't') tunnel(p === 'tunnel~');")
