# from the lessons through the rest of planet 1:  PAGE=.../dist/index.html python3 tools/skinny-ridge/ride.py run tools/skinny-ridge/crazygames/whole.py
W = BOT3.replace("const gen=P.load(o.seed,o.p);", "P.blind=1;const rr=Math.random;Math.random=()=>o.seed/1000+.0001;P.firstRide();Math.random=rr;const gen=0;")
for name, k in (('cruising', {}), ('0.3 s late', dict(lag=.3)), ('0.45 s late', dict(lag=.45)), ('pedalling hard', dict(go=.8))):
  rs = [pg.evaluate(W, dict(seed=s, p=1, **k)) for s in range(1, 31)]; bad = [r for r in rs if not r['ok']]
  print(name, len(rs)-len(bad), 'of', len(rs), 'finish planet 1', [(r['why'], round(r['t'])) for r in bad][:6])
