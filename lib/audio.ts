/**
 * 饭定了 · 音效引擎
 * 纯 Web Audio API oscillator 合成，零外部依赖，零文件体积
 */

import { STORAGE_KEYS } from "./constants";

let ctx: AudioContext | null = null;

function soundOn(): boolean {
  if (typeof window === "undefined") return true;
  return localStorage.getItem(STORAGE_KEYS.soundEnabled) !== "0";
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEYS.soundEnabled, enabled ? "1" : "0");
}

export function isSoundEnabled(): boolean {
  return soundOn();
}

function getCtx(): AudioContext {
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

/** 拖拉机专用输出：压缩 + 低频增强 + 主增益，比普通音效响得多 */
let tractorMaster: GainNode | null = null;

function getTractorOut(): GainNode {
  const c = getCtx();
  if (tractorMaster) return tractorMaster;

  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.knee.value = 8;
  comp.ratio.value = 6;
  comp.attack.value = 0.002;
  comp.release.value = 0.12;

  const shelf = c.createBiquadFilter();
  shelf.type = "lowshelf";
  shelf.frequency.value = 160;
  shelf.gain.value = 10;

  tractorMaster = c.createGain();
  tractorMaster.gain.value = 4.2;
  tractorMaster.connect(shelf);
  shelf.connect(comp);
  comp.connect(c.destination);
  return tractorMaster;
}

function osc(
  freq: number,
  type: OscillatorType,
  start: number,
  duration: number,
  gain = 0.15,
  rampDown = true,
  dest?: AudioNode,
) {
  if (!soundOn()) return;
  const c = getCtx();
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(gain, c.currentTime + start);
  if (rampDown) g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + start + duration);
  o.connect(g);
  g.connect(dest ?? c.destination);
  o.start(c.currentTime + start);
  o.stop(c.currentTime + start + duration);
}

function noise(duration: number, gain = 0.04, start = 0, dest?: AudioNode) {
  if (!soundOn()) return;
  const c = getCtx();
  const len = c.sampleRate * duration;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * gain;
  const src = c.createBufferSource();
  src.buffer = buf;
  const g = c.createGain();
  const t = c.currentTime + start;
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + duration);
  src.connect(g);
  g.connect(dest ?? c.destination);
  src.start(t);
}

/** 带通滤波噪声 — 模拟柴油排气 */
function exhaustNoise(duration: number, gain: number, start: number, center = 95, dest?: AudioNode) {
  if (!soundOn()) return;
  const c = getCtx();
  const len = c.sampleRate * duration;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const filter = c.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = center;
  filter.Q.value = 0.55;
  const g = c.createGain();
  const t = c.currentTime + start;
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + duration);
  src.connect(filter);
  filter.connect(g);
  g.connect(dest ?? c.destination);
  src.start(t);
}

/** 翻卡揭晓 — 上升音阶叮叮叮 → 咚 */
export function playReveal() {
  osc(523, "sine", 0, 0.12, 0.12);     // C5
  osc(659, "sine", 0.08, 0.12, 0.12);  // E5
  osc(784, "sine", 0.16, 0.12, 0.12);  // G5
  osc(1047, "triangle", 0.24, 0.3, 0.18); // C6 咚
}

/** SR 稀有度 — 额外金色粒子音 */
export function playSRReveal() {
  playReveal();
  setTimeout(() => {
    osc(1318, "sine", 0, 0.1, 0.08);   // E6 sparkle
    osc(1568, "sine", 0.06, 0.1, 0.08); // G6 sparkle
    osc(2093, "sine", 0.12, 0.15, 0.06); // C7 sparkle
  }, 350);
}

/** 同步开饭 Perfect — 清脆大三和弦 */
export function playPerfect() {
  osc(523, "triangle", 0, 0.2, 0.1);   // C5
  osc(659, "triangle", 0, 0.2, 0.1);   // E5
  osc(784, "triangle", 0, 0.2, 0.1);   // G5
  // 高频闪烁
  setTimeout(() => {
    osc(1318, "sine", 0, 0.08, 0.06);
    osc(1568, "sine", 0.04, 0.08, 0.06);
  }, 100);
}

/** 否决盖戳 — 低频咚 + 震动 */
export function playVeto() {
  if (!soundOn()) {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate([30, 50, 30]);
    }
    return;
  }
  osc(80, "triangle", 0, 0.35, 0.22);
  osc(55, "sine", 0.05, 0.4, 0.15);
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    navigator.vibrate([30, 50, 30]);
  }
}

/** 惩罚餐 — 下行音阶 + 低频嗡 + 教堂感 */
export function playPunishment() {
  osc(440, "square", 0, 0.6, 0.08);    // 嗡～
  osc(349, "square", 0.15, 0.5, 0.06); // 下行
  osc(261, "sawtooth", 0.3, 0.7, 0.06);// 更低
  noise(0.5, 0.02);                     // 沙沙声
}

/** 交卷封卷 — 轻巧咔嚓 */
export function playSeal() {
  osc(880, "square", 0, 0.06, 0.08);
  osc(660, "square", 0.04, 0.06, 0.06);
}

/** 点击/戳 — 极短嗒 */
export function playTick() {
  osc(1200, "sine", 0, 0.04, 0.06);
}

/** 选项切换 — 短促咔 */
export function playSelect() {
  osc(600, "square", 0, 0.05, 0.05);
  osc(900, "sine", 0.03, 0.04, 0.04);
}

/** 主操作按钮 — 轻确认感 */
export function playAction() {
  osc(440, "triangle", 0, 0.08, 0.1);
  osc(660, "triangle", 0.06, 0.1, 0.08);
}

/** 戳人 / 淘汰点击 — 啪 */
export function playPoke() {
  osc(200, "square", 0, 0.06, 0.12);
  osc(100, "triangle", 0.02, 0.08, 0.08);
}

/** 加入 / 创建成功 — 上行 */
export function playJoin() {
  osc(392, "sine", 0, 0.1, 0.1);
  osc(523, "sine", 0.08, 0.12, 0.1);
}

/** 复制成功 — 双叮 */
export function playCopy() {
  playTick();
  setTimeout(() => osc(1568, "sine", 0, 0.05, 0.05), 60);
}

/** 跳过 — 轻嗖 */
export function playSkip() {
  osc(800, "sine", 0, 0.08, 0.04);
  osc(400, "sine", 0.04, 0.1, 0.03);
}

/** 拖拉机启动 — 闷响 → 突突突 → 怠速轰鸣。返回总时长(ms)，便于跳转前留声 */
export function playTractor(): number {
  if (!soundOn()) return 0;
  getCtx().resume();
  const out = getTractorOut();

  // 点火前低频闷震
  osc(32, "sine", 0, 0.45, 0.55, true, out);
  osc(48, "triangle", 0.05, 0.5, 0.38, true, out);
  osc(24, "sine", 0.08, 0.55, 0.48, true, out);
  exhaustNoise(0.55, 0.14, 0, 65, out);

  // 八连突突，逐拍加重
  const chugs = [0.2, 0.34, 0.49, 0.64, 0.8, 0.97, 1.14, 1.32];
  for (let i = 0; i < chugs.length; i++) {
    const t = chugs[i]!;
    const punch = 0.32 + i * 0.04;
    osc(62 + i * 4, "sawtooth", t, 0.13, punch, true, out);
    osc(38, "square", t + 0.015, 0.12, punch * 0.9, true, out);
    osc(22, "sine", t + 0.022, 0.16, punch * 0.95, true, out);
    exhaustNoise(0.11, 0.12 + i * 0.015, t, 82 + i * 5, out);
  }

  // 收尾怠速 + 持续低频
  osc(52, "sawtooth", 1.52, 0.7, 0.35, true, out);
  osc(30, "triangle", 1.56, 0.75, 0.3, true, out);
  osc(20, "sine", 1.58, 0.8, 0.28, true, out);
  exhaustNoise(0.7, 0.1, 1.5, 100, out);
  noise(0.65, 0.08, 1.55, out);

  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    navigator.vibrate([80, 50, 70, 45, 85, 50, 95, 55, 110, 70, 130]);
  }

  return 2300;
}

/** 拉动引擎 — 短促轰鸣 */
export function playTractorRev() {
  if (!soundOn()) return;
  getCtx().resume();
  const out = getTractorOut();

  osc(26, "sine", 0, 0.22, 0.58, true, out);
  osc(72, "sawtooth", 0, 0.18, 0.48, true, out);
  osc(44, "square", 0.02, 0.16, 0.42, true, out);
  exhaustNoise(0.2, 0.16, 0, 105, out);
  osc(88, "sawtooth", 0.06, 0.14, 0.38, true, out);
  osc(108, "triangle", 0.1, 0.12, 0.28, true, out);

  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    navigator.vibrate([70, 40, 90, 50, 110]);
  }
}

/** 弹幕/确认 — 轻快叮 */
export function playConfirm() {
  osc(784, "triangle", 0, 0.08, 0.1);
  osc(1047, "triangle", 0.06, 0.1, 0.08);
}
