// Simulated pump for tests and for index.html?demo. Behaves like the protocol doc says.
import { encode, Decoder, INFO, KEY, STATUS, PUSH, CONTROL, ACK } from "./m5.js";

export class FakePump {
  state = [87, 0, 1, 2, 4, 1, 1, 1];
  seconds = 0;
  controls = [];        // every C0 payload received
  ignoreControl = 0;    // drop this many C0 commands
  silent = false;
  delay = 5;
  #dec = new Decoder();
  #key = 0xf4;

  constructor(notify) {
    this.notify = notify;
    this.timer = setInterval(() => { if (this.state[1] === 1) this.seconds++; }, 1000);
    this.timer.unref?.();
  }
  close() { clearInterval(this.timer); }
  status() {
    return [...this.state, this.seconds >> 8, this.seconds & 255, this.seconds >> 8, this.seconds & 255, 0, 0, 0, 0, 0, 0];
  }
  press(index, value) { this.state[index] = value; this.#send(PUSH, this.status(), 4); }
  #send(cmd, data, type = ACK) {
    const bytes = encode(cmd, data, this.#dec.key, type);
    setTimeout(() => { this.notify(bytes.slice(0, 20)); if (bytes.length > 20) this.notify(bytes.slice(20)); }, this.delay);
  }
  async write(bytes) {
    if (this.silent) return;
    for (const { cmd, data } of this.#dec.feed(bytes)) {
      if (cmd === INFO) this.#send(INFO, Object.assign(Array(53).fill(0), { 0: 7, 46: this.#key }));
      if (cmd === KEY) { this.#send(KEY, []); this.#dec.key = data[0]; }
      if (cmd === STATUS) this.#send(STATUS, this.status());
      if (cmd === CONTROL) {
        this.controls.push(data);
        if (this.ignoreControl) { this.ignoreControl--; continue; }
        [this.state[1], this.state[3], this.state[4], this.state[5], this.state[6], this.state[7]] = data;
        this.#send(CONTROL, []);
      }
    }
  }
}
