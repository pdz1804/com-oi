// Sound made with WebAudio, no file is loaded. It starts only after the first touch.
type Loop = 'sizzle' | 'boil' | 'pour' | 'fire';
export class Sound {
  on = true;
  private c: AudioContext | null = null;
  private out!: GainNode;
  private noise!: AudioBuffer;
  private loops = new Map<Loop, GainNode>();
  private want = new Map<Loop, number>();
  private bubT = 0;
  private tune = 0;
  private tuneOn = false;
  unlock() {
    if (this.c) {
      if (this.c.state === 'suspended') void this.c.resume().catch(() => {});
      return;
    }
    try {
      this.c = new AudioContext();
    } catch {
      return;
    }
    const c = this.c;
    this.out = c.createGain();
    this.out.gain.value = this.on ? 0.7 : 0;
    const comp = c.createDynamicsCompressor();
    this.out.connect(comp).connect(c.destination);
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    for (const [k, v] of this.want) this.loop(k, v);
    if (this.tuneOn) this.nextPluck();
  }
  set(on: boolean) {
    this.on = on;
    if (this.c) this.out.gain.setTargetAtTime(on ? 0.7 : 0, this.c.currentTime, 0.05);
  }
  private tone(f: number, dur: number, type: OscillatorType, vol: number, slide = 0, delay = 0) {
    const c = this.c;
    if (!c || !this.on) return;
    const t = c.currentTime + delay,
      o = c.createOscillator(),
      g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  private hiss(freq: number, q: number, dur: number, vol: number, type: BiquadFilterType = 'bandpass') {
    const c = this.c;
    if (!c || !this.on) return;
    const s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = this.noise;
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    s.connect(f).connect(g).connect(this.out);
    s.start(0, Math.random());
    s.stop(c.currentTime + dur);
  }
  tap() {
    this.tone(520, 0.07, 'sine', 0.16, 180);
  }
  drop() {
    this.tone(300, 0.12, 'sine', 0.2, -140);
    this.hiss(900, 0.8, 0.09, 0.12);
  }
  chop() {
    this.hiss(1700, 1.2, 0.06, 0.4);
    this.tone(170, 0.08, 'triangle', 0.3, -70);
  }
  tick() {
    this.hiss(3600, 6, 0.03, 0.18);
  }
  knob() {
    this.hiss(2400, 4, 0.04, 0.3);
    this.tone(240, 0.05, 'square', 0.04);
  }
  good() {
    [659, 784, 988].forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.16, 0, i * 0.07));
  }
  meh() {
    this.tone(392, 0.18, 'triangle', 0.14);
    this.tone(349, 0.26, 'triangle', 0.14, 0, 0.12);
  }
  bad() {
    this.tone(220, 0.3, 'sawtooth', 0.07, -70);
  }
  bell() {
    [1568, 2093].forEach((f) => this.tone(f, 1.1, 'sine', 0.13));
  }
  win() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.5, 'triangle', 0.17, 0, i * 0.1));
  }
  /** Background sound: 0 is off. */
  loop(k: Loop, v: number) {
    this.want.set(k, v);
    const c = this.c;
    if (!c) return;
    let g = this.loops.get(k);
    if (!g) {
      if (v <= 0) return;
      const s = c.createBufferSource(),
        f = c.createBiquadFilter();
      g = c.createGain();
      g.gain.value = 0;
      s.buffer = this.noise;
      s.loop = true;
      s.playbackRate.value = k === 'boil' ? 0.35 : 1;
      f.type = k === 'sizzle' ? 'highpass' : k === 'pour' ? 'bandpass' : 'lowpass';
      f.frequency.value = k === 'sizzle' ? 4200 : k === 'pour' ? 1500 : k === 'boil' ? 420 : 240;
      f.Q.value = k === 'pour' ? 0.7 : 0.4;
      s.connect(f).connect(g).connect(this.out);
      s.start();
      this.loops.set(k, g);
    }
    g.gain.setTargetAtTime(v * ({ sizzle: 0.13, boil: 0.5, pour: 0.22, fire: 0.3 } as const)[k], c.currentTime, 0.12);
  }
  quiet() {
    for (const k of ['sizzle', 'boil', 'pour', 'fire'] as const) this.loop(k, 0);
  }
  /** Called every frame: bubbles popping while water boils. */
  frame(dt: number) {
    const b = this.want.get('boil') ?? 0;
    if (b < 0.1) return;
    this.bubT -= dt;
    if (this.bubT < 0) {
      this.bubT = 0.05 + (Math.random() * 0.2) / b;
      this.tone(160 + Math.random() * 260, 0.07, 'sine', 0.05 * b, 190);
    }
  }
  /** Background music: a sparse, quiet pentatonic pluck. */
  music(on: boolean) {
    this.tuneOn = on;
    if (!on) clearTimeout(this.tune);
    else if (this.c) {
      clearTimeout(this.tune);
      this.nextPluck();
    }
  }
  private idx = 4;
  private nextPluck() {
    const sc = [196, 220, 261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3];
    this.idx = Math.min(sc.length - 1, Math.max(0, this.idx + Math.round((Math.random() - 0.5) * 4)));
    const c = this.c;
    if (c && this.on && !document.hidden) {
      this.pluck(sc[this.idx]!, 0.1);
      if (Math.random() < 0.3) this.pluck(sc[Math.max(0, this.idx - 3)]!, 0.06);
    }
    this.tune = window.setTimeout(
      () => this.tuneOn && this.nextPluck(),
      [320, 480, 640, 960][Math.floor(Math.random() * 4)],
    );
  }
  private pluck(f: number, vol: number) {
    const c = this.c!,
      n = Math.round(c.sampleRate / f),
      len = Math.floor(c.sampleRate * 1.5),
      b = c.createBuffer(1, len, c.sampleRate),
      d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    for (let i = n; i < len; i++) d[i] = (d[i - n]! + d[i - n + 1]!) * 0.4975;
    const s = c.createBufferSource(),
      g = c.createGain(),
      l = c.createBiquadFilter();
    l.type = 'lowpass';
    l.frequency.value = 2600;
    g.gain.value = vol;
    s.buffer = b;
    s.connect(l).connect(g).connect(this.out);
    s.start();
  }
}
export const buzz = (ms: number | number[]) => {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* no vibration support */
  }
};
