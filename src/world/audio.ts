import { ZONES } from "./data";

const BPM = 128;
const STEP = 60 / BPM / 4;
const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD = 0.12;

const SEMITONE = (root: number, steps: number) => root * Math.pow(2, steps / 12);

const PENTA = [0, 3, 5, 7, 10, 12, 15];

type Voice = {
  osc: OscillatorNode;
  gain: GainNode;
};

export class SignalAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private droneBus: GainNode | null = null;
  private pulseBus: GainNode | null = null;
  private accentBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private droneVoices: Voice[] = [];
  private droneFilter: BiquadFilterNode | null = null;
  private accentVoices: Voice[] = [];
  private accentFilter: BiquadFilterNode | null = null;
  private accentRoot: OscillatorNode | null = null;
  private noise: AudioBuffer | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private step = 0;
  private nextTime = 0;
  private muted = false;
  private intensity = 0;
  private running = false;

  get isRunning() {
    return this.running;
  }

  async start() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") await this.ctx.resume();
      return;
    }
    const Ctor: typeof AudioContext | undefined =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;

    const ctx = new Ctor();
    this.ctx = ctx;
    if (ctx.state === "suspended") await ctx.resume();
    if (this.ctx !== ctx) return;

    const master = ctx.createGain();
    master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 6;
    comp.attack.value = 0.004;
    comp.release.value = 0.25;
    master.connect(comp).connect(ctx.destination);
    this.master = master;

    this.noise = this.createNoise(ctx, 2);

    const bus = (level: number) => {
      const gain = ctx.createGain();
      gain.gain.value = level;
      gain.connect(master);
      return gain;
    };
    this.droneBus = bus(0.5);
    this.pulseBus = bus(0.32);
    this.accentBus = bus(0);
    this.sfxBus = bus(0.42);

    this.buildDrone(ctx);
    this.buildAccent(ctx);

    this.nextTime = ctx.currentTime + 0.1;
    this.timer = setInterval(() => this.tick(), LOOKAHEAD_MS);
    this.running = true;

    master.gain.setValueAtTime(0, ctx.currentTime);
    master.gain.linearRampToValueAtTime(this.muted ? 0 : 0.9, ctx.currentTime + 2.2);
  }

  private createNoise(ctx: AudioContext, seconds: number) {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    }
    return buffer;
  }

  private buildDrone(ctx: AudioContext) {
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;
    filter.Q.value = 3.2;
    filter.connect(this.droneBus!);
    this.droneFilter = filter;

    const root = 55;
    const spec: { hz: number; type: OscillatorType; detune: number; level: number }[] = [
      { hz: root, type: "sawtooth", detune: -7, level: 0.16 },
      { hz: root, type: "sawtooth", detune: 8, level: 0.14 },
      { hz: root * 1.5, type: "triangle", detune: -4, level: 0.11 },
      { hz: root * 2.02, type: "triangle", detune: 6, level: 0.06 },
    ];

    for (const voice of spec) {
      const osc = ctx.createOscillator();
      osc.type = voice.type;
      osc.frequency.value = voice.hz;
      osc.detune.value = voice.detune;
      const gain = ctx.createGain();
      gain.gain.value = voice.level;
      osc.connect(gain).connect(filter);
      osc.start();
      this.droneVoices.push({ osc, gain });
    }

    // wind / rain bed
    const rain = ctx.createBufferSource();
    rain.buffer = this.noise;
    rain.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = "bandpass";
    rainFilter.frequency.value = 2400;
    rainFilter.Q.value = 0.6;
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.09;
    rain.connect(rainFilter).connect(rainGain).connect(this.droneBus!);
    rain.start();

    // slow filter sweep so the pad never sits still
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.045;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 170;
    lfo.connect(lfoGain).connect(filter.frequency);
    lfo.start();
  }

  private buildAccent(ctx: AudioContext) {
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 520;
    filter.Q.value = 1.4;
    filter.connect(this.accentBus!);
    this.accentFilter = filter;

    const root = ZONES[0]?.rootHz ?? 146.83;
    const rootOsc = ctx.createOscillator();
    rootOsc.type = "sawtooth";
    rootOsc.frequency.value = root;
    rootOsc.connect(filter);
    rootOsc.start();
    this.accentRoot = rootOsc;

    const spec: { mult: number; type: OscillatorType; detune: number; level: number }[] = [
      { mult: 1, type: "triangle", detune: 0, level: 0.2 },
      { mult: 1.5, type: "triangle", detune: 6, level: 0.14 },
      { mult: 2, type: "sine", detune: -6, level: 0.1 },
      { mult: 3, type: "sine", detune: 9, level: 0.05 },
    ];
    for (const voice of spec) {
      const osc = ctx.createOscillator();
      osc.type = voice.type;
      osc.frequency.value = root * voice.mult;
      osc.detune.value = voice.detune;
      const gain = ctx.createGain();
      gain.gain.value = voice.level;
      osc.connect(gain).connect(filter);
      osc.start();
      this.accentVoices.push({ osc, gain });
    }
  }

  private tick() {
    const ctx = this.ctx;
    if (!ctx) return;
    while (this.nextTime < ctx.currentTime + SCHEDULE_AHEAD) {
      this.scheduleStep(this.step, this.nextTime);
      this.step = (this.step + 1) % 64;
      this.nextTime += STEP;
    }
  }

  private scheduleStep(step: number, time: number) {
    const ctx = this.ctx!;
    const bar = Math.floor(step / 16);

    if (step % 16 === 0 || step % 16 === 7 || step % 16 === 10) this.kick(time);
    if (step % 8 === 4) this.clap(time);
    if (step % 2 === 1) this.hat(time, step % 4 === 1 ? 0.05 : 0.03);
    if (step % 32 === 0) {
      this.sub(SEMITONE(55, bar % 2 === 0 ? 0 : 5), time, STEP * 8);
    }
    if (step % 16 === 12 && bar % 2 === 1)
      this.pluck(time, SEMITONE(220, PENTA[(bar + 3) % PENTA.length]!));
  }

  private kick(time: number) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(132, time);
    osc.frequency.exponentialRampToValueAtTime(41, time + 0.11);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.85, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.32);
    osc.connect(gain).connect(this.pulseBus!);
    osc.start(time);
    osc.stop(time + 0.36);
  }

  private clap(time: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1700;
    filter.Q.value = 1.1;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.3, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.19);
    src.connect(filter).connect(gain).connect(this.pulseBus!);
    src.start(time);
    src.stop(time + 0.22);
  }

  private hat(time: number, level: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 7200;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);
    src.connect(filter).connect(gain).connect(this.pulseBus!);
    src.start(time);
    src.stop(time + 0.06);
  }

  private sub(hz: number, time: number, duration: number) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = hz;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.32, time + 0.09);
    gain.gain.setValueAtTime(0.32, time + duration - 0.25);
    gain.gain.linearRampToValueAtTime(0.0001, time + duration);
    osc.connect(gain).connect(this.pulseBus!);
    osc.start(time);
    osc.stop(time + duration + 0.05);
  }

  private pluck(time: number, hz: number) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.value = hz;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.14, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.42);
    osc.connect(gain).connect(this.pulseBus!);
    osc.start(time);
    osc.stop(time + 0.45);
  }

  private blip(
    hz: number,
    time: number,
    level: number,
    type: OscillatorType = "triangle",
    hold = 0.16,
  ) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(hz, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(level, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + hold);
    osc.connect(gain).connect(this.sfxBus!);
    osc.start(time);
    osc.stop(time + hold + 0.05);
  }

  playDiscovery(zoneRootHz: number) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + 0.02;
    PENTA.forEach((step, index) => {
      this.blip(SEMITONE(zoneRootHz * 2, step), t + index * 0.075, 0.22, "triangle", 0.3);
    });
    this.blip(zoneRootHz, t, 0.2, "sine", 0.9);
  }

  playEgg(hz: number) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + 0.02;
    [0, 7, 12, 19, 24].forEach((step, index) => {
      this.blip(SEMITONE(hz * 2, step), t + index * 0.06, 0.16 - index * 0.02, "sine", 1.1);
    });
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1200, t);
    filter.frequency.exponentialRampToValueAtTime(7000, t + 0.5);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    src.connect(filter).connect(gain).connect(this.sfxBus!);
    src.start(t);
    src.stop(t + 0.75);
  }

  playComplete() {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + 0.05;
    [0, 3, 7, 10, 12, 19].forEach((step, index) => {
      this.blip(SEMITONE(130.81, step), t + index * 0.11, 0.2, "triangle", 1.6);
    });
  }

  /** Retunes the accent pad and opens its filter when the visitor enters a zone. */
  setZone(zoneId: string | null) {
    const ctx = this.ctx;
    if (!ctx || !this.accentBus) return;
    const zone = ZONES.find((item) => item.id === zoneId);
    const now = ctx.currentTime;
    if (!zone) {
      this.accentBus.gain.cancelScheduledValues(now);
      this.accentBus.gain.setTargetAtTime(0, now, 0.5);
      this.intensity = Math.max(0, this.intensity - 1);
      return;
    }
    const root = zone.rootHz;
    this.accentRoot?.frequency.setTargetAtTime(root, now, 0.35);
    this.accentVoices.forEach((voice, index) => {
      const mult = [1, 1.5, 2, 3][index] ?? 1;
      voice.osc.frequency.setTargetAtTime(root * mult, now, 0.35);
    });
    this.accentFilter?.frequency.setTargetAtTime(root * 3.4, now, 0.4);
    this.accentBus.gain.cancelScheduledValues(now);
    this.accentBus.gain.setTargetAtTime(0.3, now, 0.45);
    this.intensity = Math.min(1, this.intensity + 1);
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    this.master.gain.cancelScheduledValues(ctx.currentTime);
    this.master.gain.setTargetAtTime(muted ? 0 : 0.9, ctx.currentTime, 0.12);
  }

  /** Opens the filter as the visitor reaches full spectrum. */
  setDiscovery(complete: boolean) {
    const ctx = this.ctx;
    if (!ctx || !this.droneFilter) return;
    this.droneFilter.frequency.setTargetAtTime(complete ? 900 : 420, ctx.currentTime, 1.5);
  }

  dispose() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.droneVoices.forEach((voice) => voice.osc.stop());
    this.accentVoices.forEach((voice) => voice.osc.stop());
    this.accentRoot?.stop();
    void this.ctx?.close();
    this.ctx = null;
    this.running = false;
  }
}

let singleton: SignalAudio | null = null;

export const getAudio = () => {
  singleton ??= new SignalAudio();
  return singleton;
};

export function stopAudio() {
  const audio = singleton;
  singleton = null;
  audio?.dispose();
}
