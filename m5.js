// Momcozy M5 Smart protocol and control logic. No DOM, no Bluetooth API.
export const COMPANY_ID = 0x07aa;
export const SERVICE = "0000af00-0000-1000-8000-00805f9b34fb";
export const WRITE = "0000af01-0000-1000-8000-00805f9b34fb";
export const NOTIFY = "0000af02-0000-1000-8000-00805f9b34fb";
export const ACK = 1, NACK = 2;
export const INFO = 0xf0, KEY = 0xfd, STATUS = 0xb0, PUSH = 0xd0, CONTROL = 0xc0;
export const MAX_LEVEL = 9;
export const MODES = { 1: "Massage", 2: "Expression", 3: "Mixed", 4: "Custom" };
const PLAINTEXT = new Set([INFO, KEY, 0xf7]);

const checksum = (bytes) => ~bytes.reduce((a, b) => a + b, 0) & 0xff;

export function encode(cmd, data = [], key = 0, type = 0) {
  const plain = [0xaa, 0x55, type, cmd, data.length, ...data];
  const k = PLAINTEXT.has(cmd) ? 0 : key;
  return Uint8Array.from([...plain.slice(0, 5), ...[...data].map((b) => b ^ k), checksum(plain)]);
}

export class Decoder {
  key = 0;
  buf = [];
  feed(chunk) {
    this.buf.push(...chunk);
    const out = [];
    for (;;) {
      const i = this.buf.indexOf(0xaa);
      if (i < 0) { this.buf = []; return out; }
      this.buf.splice(0, i);
      if (this.buf.length < 5) return out;
      const n = this.buf[4];
      if (this.buf[1] !== 0x55 || n > 127) { this.buf.shift(); continue; }
      if (this.buf.length < n + 6) return out;
      const head = this.buf.slice(0, 5);
      const k = PLAINTEXT.has(head[3]) ? 0 : this.key;
      const data = this.buf.slice(5, 5 + n).map((b) => b ^ k);
      if (checksum([...head, ...data]) !== this.buf[5 + n]) { this.buf.shift(); continue; }
      this.buf.splice(0, n + 6);
      out.push({ type: head[2], cmd: head[3], data });
    }
  }
}

export function parseStatus(d) {
  if (!d.length) throw new Error("The pump sent an empty status.");
  const b = (i) => d[i] ?? 0;
  return {
    battery: Math.min(b(0), 100), status: b(1), side: b(2), mode: b(3), level: b(4),
    customMode: b(5), customLevel: b(6), frequency: b(7), totalTime: b(8) * 256 + b(9), error: b(13),
  };
}

export const isRunning = (s) => s.status === 1 || s.status === 8;
export const activeLevel = (s) => (s.mode === 4 ? s.customLevel : s.level);
export const withLevel = (s, n) => {
  const level = Math.max(1, Math.min(MAX_LEVEL, n));
  return s.mode === 4 ? { ...s, customLevel: level } : { ...s, level };
};

// C0 rewrites the pump's whole state, so always start from a current status.
export function controlPayload(s) {
  const run = s.status === 5 ? 0 : s.status;
  if (run !== 0) { // a stop must never be refused
    if (![1, 2, 8].includes(run)) throw new Error("The pump is busy. Try again in a moment.");
    if (!MODES[s.mode]) throw new Error("The pump reports a mode this page doesn't know.");
    if (activeLevel(s) > MAX_LEVEL) throw new Error("The pump reports a level this page doesn't know.");
  }
  return [run, s.mode, s.level || 1, s.customMode, s.customLevel || 1, s.frequency, 255, 255, 255, 255];
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class Session {
  last = null;      // latest status
  lastAt = 0;       // when it arrived
  busy = false;     // a change other than stop is in progress
  #decoder = new Decoder();
  #waiters = [];
  #queue = Promise.resolve();
  #stops = 0;

  constructor(write, onStatus = () => {}, { timeout = 3000, settle = 250 } = {}) {
    Object.assign(this, { write, onStatus, timeout, settle });
  }

  receive(bytes) {
    for (const f of this.#decoder.feed(bytes)) {
      if ((f.cmd === STATUS || f.cmd === PUSH) && f.type !== NACK && f.data.length) {
        this.last = parseStatus(f.data);
        this.lastAt = Date.now();
        this.onStatus(this.last);
      }
      this.#waiters = this.#waiters.filter((w) => w.cmd !== f.cmd || (w.resolve(f), false));
    }
  }

  #ask(cmd, data = []) {
    const bytes = encode(cmd, data, this.#decoder.key);
    return new Promise((resolve, reject) => {
      const w = { cmd };
      const done = (fn) => (v) => { clearTimeout(t); this.#waiters = this.#waiters.filter((x) => x !== w); fn(v); };
      const t = setTimeout(() => done(reject)(new Error("The pump didn't answer.")), this.timeout);
      w.resolve = done(resolve);
      this.#waiters.push(w);
      // One write at a time, in order.
      const sent = this.#queue.then(() => this.write(bytes));
      this.#queue = sent.catch(() => {});
      sent.catch(done(reject));
    });
  }

  // Only reads: connecting never starts or changes the pump.
  async handshake() {
    const info = await this.#ask(INFO, [0xaa, 0x55, 0x11, 0x00]);
    if (info.type === NACK || info.data[0] !== 7) throw new Error("This isn't an M5 Smart.");
    const key = info.data[46] ?? 0;
    if (key) {
      const r = await this.#ask(KEY, [key]).catch(() => null);
      if (r?.type === ACK) this.#decoder.key = key;
    }
    return this.refresh();
  }

  async refresh() {
    const f = await this.#ask(STATUS);
    if (f.type === NACK || !f.data.length) throw new Error("The pump didn't share its status.");
    return parseStatus(f.data);
  }

  // Reads the current state, applies one change, sends it, then reads back.
  // `edit` returns the new state, or null when there is nothing to do.
  async change(edit) {
    if (this.busy) return this.last;
    this.busy = true;
    const stops = this.#stops;
    try {
      const next = edit(await this.refresh());
      if (!next || stops !== this.#stops) return this.last; // stop was pressed meanwhile
      const r = await this.#ask(CONTROL, controlPayload(next));
      if (r.type === NACK) throw new Error("The pump refused the change.");
      await sleep(this.settle);
      return await this.refresh();
    } finally {
      this.busy = false;
    }
  }

  changeLevel(delta) { return this.change((s) => withLevel(s, activeLevel(s) + delta)); }
  setMode(mode) { return this.change((s) => (s.mode === mode ? null : { ...s, mode })); }
  start() { return this.change((s) => (isRunning(s) ? null : { ...s, status: 1 })); }

  // Goes out at once from the last known state, and cancels any pending change.
  async stop() {
    this.#stops++;
    for (let i = 0; i < 2; i++) {
      await this.#ask(CONTROL, controlPayload({ ...this.last, status: 0 })).catch(() => {});
      await sleep(this.settle);
      const s = await this.refresh().catch(() => null);
      if (s && !isRunning(s)) return s;
    }
    throw new Error("Stop wasn't confirmed. Use the button on the pump.");
  }
}
