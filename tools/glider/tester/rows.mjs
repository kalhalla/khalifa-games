// result rows: planned first (UNTESTED), then judged. A check that never ran stays UNTESTED.
import fs from 'fs';
export class Rows {
  constructor(file) { this.file = file; this.rows = []; this.t0 = Date.now(); }
  plan(check, site) { if (!this.find(check, site)) this.rows.push({ check, site, status: 'UNTESTED', note: 'did not run' }); this.save(); }
  find(c, s) { return this.rows.find(r => r.check === c && r.site === s); }
  set(check, site, ok, note = '') { let r = this.find(check, site); if (!r) this.rows.push(r = { check, site }); r.status = ok === null ? 'UNTESTED' : ok ? 'PASS' : 'FAIL'; r.note = String(note); this.save(); return ok; }
  // run fn; it returns a list of complaints ([] = pass) and a note. A throw is a FAIL with the message.
  async run(check, site, fn) { try { const [bad, note] = await fn(); this.set(check, site, !bad.length, bad.length ? bad.join('; ') + (note ? '  [' + note + ']' : '') : note); } catch (e) { this.set(check, site, false, 'check threw: ' + String(e.message).slice(0, 300)); } }
  save(done) { fs.writeFileSync(this.file, JSON.stringify({ done: !!done, secs: Math.round((Date.now() - this.t0) / 1000), rows: this.rows }, null, 1)); }
}
export const TMP = (process.env.SUITE_OUT || new URL('./out', import.meta.url).pathname) + '/';
export const label = s => s.map + '/' + s.id;
