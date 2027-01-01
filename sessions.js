// Pumping sessions: run time tracking, unsaved sessions and saved records. No DOM.
// Everything stays in this browser's storage.
export const MIN_SECONDS = 60;          // shorter runs don't open the save sheet by themselves
export const SHORT_SECONDS = 10;        // but can still be saved once the pumps are gone
export const GAP = 30 * 60 * 1000;      // a longer break starts a new session
export const MAX_ML = 300;
const SIDES = ["left", "right"];
const blank = () => ({ at: 0, until: 0, left: 0, right: 0, asked: 0 });

export const seconds = (d) => Math.round(Math.max(d.left, d.right));
export const sides = (d) => SIDES.filter((s) => d[s] > 0);
export const total = (r) => (r.left ?? 0) + (r.right ?? 0);
export const clampMl = (v) => Math.max(0, Math.min(MAX_ML, Math.round(Number(v) || 0)));

export class Log {
  constructor(storage, prefix = "pump") {
    this.storage = storage;
    this.prefix = prefix;
    const s = this.#read("sessions", {});
    this.current = { ...blank(), ...s.current };
    this.pending = Array.isArray(s.pending) ? s.pending : [];
    this.seen = s.seen ?? {};   // last run time each pump reported, and when
  }

  #read(name, fallback) {
    const key = `${this.prefix}.${name}`;
    let raw = null;
    try {
      raw = this.storage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw) ?? fallback;
    } catch {
      // Never overwrite something unreadable: keep a copy aside.
      try { if (raw !== null) this.storage.setItem(key + ".unreadable", raw); } catch {}
      return fallback;
    }
  }
  #write(name, value) { this.storage.setItem(`${this.prefix}.${name}`, JSON.stringify(value)); }
  #keep() {
    try { this.#write("sessions", { current: this.current, pending: this.pending, seen: this.seen }); } catch {}
  }

  // Feed every run time the pump reports. `fresh` marks the first one after connecting;
  // `guess` is how many of the seconds we counted on ourselves since its last report.
  track(side, runTime, { running, fresh = false, guess = 0, now = Date.now() }) {
    const last = this.seen[side];
    const step = last ? runTime - last.total : 0;
    // Ran on while this page was away, so it is still the same session.
    const ranOn = last && step > 0 && Math.abs(step - (now - last.at) / 1000) < 60;
    if (fresh && !ranOn && now - this.current.until > GAP) {
      if (seconds(this.current) >= MIN_SECONDS) this.pending.push(this.current);
      this.current = blank();
    }
    const c = this.current;
    const unknown = !last || (fresh && !ranOn && now - last.at > GAP && !c[side]);
    let add;
    if (unknown) add = running ? runTime : 0;      // an old stopped time isn't this session
    else if (step >= -(last.guess ?? 0)) add = step; // a step back within our guess corrects it
    else add = runTime;                            // the pump restarted from zero
    const before = seconds(c);
    c[side] = Math.max(0, c[side] + add);
    if (!before && seconds(c)) c.at = now - seconds(c) * 1000;
    if (add || running) c.until = now;
    this.seen[side] = { total: runTime, at: now, guess };
    this.#keep();
  }

  // The unsaved session to offer, oldest first.
  get next() { return this.offer(); }
  offer(min = MIN_SECONDS) { return this.pending[0] ?? (seconds(this.current) >= min ? this.current : null); }
  // True once per stretch of pumping, so the sheet doesn't keep reopening.
  shouldAsk() {
    const s = seconds(this.current);
    if (s < MIN_SECONDS || s <= this.current.asked) return false;
    this.current.asked = s;
    this.#keep();
    return true;
  }
  drop(draft) {
    if (draft === this.current) this.current = blank();
    else this.pending = this.pending.filter((d) => d !== draft);
    this.#keep();
  }
  putBack(draft) { this.pending.push(draft); this.#keep(); }

  // Saved records, newest first. Read each time, so two open tabs don't overwrite each other.
  records() {
    const list = this.#read("records", []);
    return (Array.isArray(list) ? list : []).sort((a, b) => b.at - a.at);
  }
  save(record) {  // throws if the browser can't store it
    const r = { ...record, id: record.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}` };
    this.#write("records", [...this.records().filter((x) => x.id !== r.id), r]);
    return r;
  }
  remove(id) { this.#write("records", this.records().filter((r) => r.id !== id)); }
}

const two = (n) => String(n).padStart(2, "0");
export const dayKey = (at) => { const d = new Date(at); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
export const hour = (at) => { const d = new Date(at); return `${two(d.getHours())}:${two(d.getMinutes())}`; };

// Opens directly in Excel: byte order mark, and the separator the language expects.
export function csv(records, headings, separator = ",") {
  const rows = [...records].sort((a, b) => a.at - b.at).map((r) => [
    dayKey(r.at), hour(r.at), `${Math.floor(r.seconds / 3600)}:${two(Math.floor(r.seconds / 60) % 60)}:${two(r.seconds % 60)}`,
    r.left ?? "", r.right ?? "", total(r)]);
  return "\ufeff" + [headings, ...rows].map((r) => r.join(separator)).join("\r\n") + "\r\n";
}
