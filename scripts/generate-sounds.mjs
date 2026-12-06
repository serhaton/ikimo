/**
 * Ikimo ses üretici: uygulamadaki bütün ses efektleri burada, saf JavaScript ile
 * (sinüs + tohumlu gürültü + zarflar) sentezlenir ve assets/sounds/ altına 22050 Hz,
 * mono, 16 bit WAV olarak yazılır.
 *
 *   node scripts/generate-sounds.mjs
 *
 * - Bağımlılık yok, indirilen örnek ya da kayıt yok: seslerin tamamı özgündür.
 * - Deterministik: her çalıştırmada bayt bayt aynı dosyalar çıkar.
 * - Yazdıktan sonra her dosyayı diskten okuyup doğrular (başlık, süre, sessizlik, kırpılma).
 *
 * Kalbi `punch`: zımbanın kâğıdı delmesi. Tok bir "kıt": çok kısa gürültü tıkı (zımba ağzı),
 * hızla düşen pes bir gövde (masa) ve arkasından küçük bir kâğıt hışırtısı.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RATE = 22050;
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'sounds');
const TAU = Math.PI * 2;

function makeNoise(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return (s / 4294967296) * 2 - 1;
  };
}

/** `seconds` uzunluğunda şerit; `fn(t)` örnek değeri döner. */
function render(seconds, fn) {
  const n = Math.round(seconds * RATE);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = fn(i / RATE);
  return out;
}

/** Frekansı kayan ton: faz biriktirilir. */
function glide(seconds, from, to, curve = 3) {
  let phase = 0;
  return render(seconds, (t) => {
    const p = t / seconds;
    const f = to + (from - to) * Math.exp(-curve * p * 4);
    phase += (TAU * f) / RATE;
    return Math.sin(phase);
  });
}

const mix = (length, ...layers) => {
  const out = new Float32Array(Math.round(length * RATE));
  for (const [at, samples, gain] of layers) {
    const start = Math.round(at * RATE);
    for (let i = 0; i < samples.length && start + i < out.length; i++) out[start + i] += samples[i] * gain;
  }
  return out;
};

const decay = (samples, rate) => samples.map((v, i) => v * Math.exp((-rate * i) / RATE));

/** Kısa gürültü patlaması; `tone` 0–1: tek kutuplu alçak geçiren süzgecin açıklığı. */
function burst(seconds, seed, tone, rate) {
  const noise = makeNoise(seed);
  let last = 0;
  return decay(render(seconds, () => (last += tone * (noise() - last))), rate);
}

const bell = (seconds, f, rate = 9) =>
  decay(render(seconds, (t) => Math.sin(TAU * f * t) + 0.35 * Math.sin(TAU * f * 2.01 * t) + 0.12 * Math.sin(TAU * f * 3.02 * t)), rate);

function punch(pitch = 1) {
  return mix(
    0.2,
    [0, burst(0.012, 7, 0.9, 420), 0.9], // zımba ağzı
    [0.002, decay(glide(0.12, 210 * pitch, 78 * pitch, 2.4), 46), 1.0], // tok gövde
    [0.004, decay(glide(0.05, 520 * pitch, 240 * pitch, 3), 90), 0.35], // "k" sertliği
    [0.03, burst(0.09, 11, 0.25, 55), 0.12], // kâğıt
  );
}

const effects = {
  tap: () => mix(0.06, [0, decay(glide(0.05, 900, 620, 3), 80), 0.6], [0, burst(0.008, 3, 0.8, 500), 0.25]),
  punch: () => punch(1),
  // Yarım damga: aynı kıt, biraz daha tiz ve hafif.
  half: () => punch(1.28),
  // Damga tamamlandı: kıt + küçük bir çın.
  full: () => mix(0.5, [0, punch(1), 1], [0.03, bell(0.45, 1318.5, 11), 0.28], [0.03, bell(0.45, 1975.5, 14), 0.12]),
  // Kart doldu: dört basamak yukarı.
  win: () =>
    mix(
      1.3,
      [0, punch(1), 0.8],
      [0.05, bell(0.5, 659.3), 0.34],
      [0.17, bell(0.5, 784), 0.34],
      [0.29, bell(0.5, 987.8), 0.34],
      [0.41, bell(0.85, 1318.5, 5), 0.4],
      [0.41, bell(0.85, 1568, 6), 0.18],
    ),
  nope: () => mix(0.22, [0, decay(glide(0.08, 190, 150, 2), 30), 0.8], [0.1, decay(glide(0.1, 160, 120, 2), 28), 0.8]),
};

/** Dosyalar arası denge (tepe düzeyi). */
const GAIN = { tap: 0.35, punch: 0.92, half: 0.8, full: 0.92, win: 0.9, nope: 0.5 };

function fadeEdges(samples) {
  const edge = Math.min(64, samples.length >> 2);
  for (let i = 0; i < edge; i++) {
    samples[i] *= i / edge;
    samples[samples.length - 1 - i] *= i / edge;
  }
  return samples;
}

function wav(samples, gain) {
  let peak = 0;
  for (const v of samples) peak = Math.max(peak, Math.abs(v));
  const scale = peak > 0 ? gain / peak : 0;
  const buffer = Buffer.alloc(44 + samples.length * 2);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + samples.length * 2, 4);
  buffer.write('WAVEfmt ', 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(RATE, 24);
  buffer.writeUInt32LE(RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) buffer.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i] * scale)) * 32767), 44 + i * 2);
  return buffer;
}

mkdirSync(OUT, { recursive: true });
let failed = 0;
for (const [name, make] of Object.entries(effects)) {
  const file = join(OUT, `${name}.wav`);
  writeFileSync(file, wav(fadeEdges(make()), GAIN[name]));
  const data = readFileSync(file);
  const count = (data.length - 44) / 2;
  let peak = 0;
  let sum = 0;
  let clipped = 0;
  for (let i = 0; i < count; i++) {
    const v = data.readInt16LE(44 + i * 2) / 32768;
    peak = Math.max(peak, Math.abs(v));
    sum += v * v;
    if (Math.abs(v) > 0.999) clipped++;
  }
  const problems = [];
  if (data.toString('ascii', 0, 4) !== 'RIFF' || data.readUInt32LE(24) !== RATE) problems.push('başlık bozuk');
  if (peak < 0.1) problems.push('çok kısık');
  if (clipped > 0) problems.push('kırpılma');
  if (count / RATE > 1.5) problems.push('çok uzun');
  failed += problems.length;
  console.log(`${problems.length ? '✗' : '✓'} ${`${name}.wav`.padEnd(11)} ${(count / RATE).toFixed(2)} sn  tepe ${peak.toFixed(2)}  RMS ${Math.sqrt(sum / count).toFixed(3)} ${problems.join(', ')}`);
}
if (failed) process.exit(1);
