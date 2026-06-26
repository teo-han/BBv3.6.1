// Xorshift32 tabanlı deterministik RNG.
//
// next(): [0, 1) aralığı — 0x100000000 (2^32) ile bölme.
// YENİ: shuffle, sample, rollChance, gaussian, getState/setState.
// YENİ: hashSeedStrong, hashDailySeed, hashGameSeed, createSeededRNG.

export class RNG {
  constructor(seed = Date.now()) {
    this.state = seed >>> 0;
    if (this.state === 0) this.state = 0x9e3779b9;
  }

  // [0, 1) aralığında float — Xorshift32
  next() {
    let x = this.state;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.state = x >>> 0;
    return this.state / 0x100000000;
  }

  // [0, max) aralığında integer
  int(max) {
    if (max <= 0) return 0;
    return Math.floor(this.next() * max);
  }

  // [min, max] aralığında integer (her ikisi dahil)
  intRange(min, max) {
    return min + this.int(max - min + 1);
  }

  // Diziden rastgele eleman seç
  pick(items) {
    if (!items.length) return undefined;
    return items[this.int(items.length)];
  }

  // Ağırlıklı rastgele seçim
  weighted(items, weightFn) {
    if (!items.length) return undefined;
    const weights = items.map((item) => Math.max(0.0001, weightFn(item)));
    const total = weights.reduce((a, b) => a + b, 0);
    let roll = this.next() * total;
    for (let i = 0; i < items.length; i++) {
      roll -= weights[i];
      if (roll <= 0) return items[i];
    }
    return items[items.length - 1];
  }

  // Fisher-Yates in-place shuffle
  shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = this.int(i + 1);
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  // Diziden count kadar örnek (tekrarsız)
  sample(items, count) {
    if (count >= items.length) return [...items];
    const pool = [...items];
    this.shuffle(pool);
    return pool.slice(0, count);
  }

  // probability [0,1] ihtimalle true
  rollChance(probability) {
    return this.next() < probability;
  }

  // Box-Muller normal dağılım (mean=0, std=1)
  gaussian(mean = 0, std = 1) {
    const u1 = Math.max(1e-10, this.next());
    const u2 = this.next();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    return mean + z * std;
  }

  // State serialize/restore
  getState() { return this.state; }
  setState(state) { this.state = (state >>> 0) || 0x9e3779b9; }
}

// ── Seed fonksiyonları ──────────────────────────────────────────────────────

// FNV-1a 32-bit hash — orijinal ile uyumlu (eski save'ler korunur)
export function hashSeed(...parts) {
  let h = 2166136261;
  const str = parts.join('|');
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

// İki aşamalı FNV — daily challenge gibi kritik yerler için
export function hashSeedStrong(...parts) {
  const h1 = hashSeed(...parts);
  const h2 = hashSeed(h1.toString(16), ...parts.reverse());
  return ((h1 ^ (h2 << 16) ^ (h2 >>> 16)) >>> 0);
}

// Daily challenge seed — sadece statik alanlar
export function hashDailySeed(dailySeed, dailyDate, setCounter, boardSignature) {
  return hashSeedStrong('daily-v2', dailySeed ?? '', dailyDate ?? '', String(setCounter), boardSignature ?? '');
}

// Normal oyun seed — tüm dinamik alanlar dahil
export function hashGameSeed(player, boardSignature, ddaEnabled) {
  return hashSeed(
    'tray-v33',
    player.level,
    player.mode,
    player.setCounter,
    player.score,
    player.moves,
    player.lines,
    player.drought,
    player.dailySeed ?? '',
    player.runKind ?? '',
    boardSignature,
    ddaEnabled ? 'dda' : 'fair-random'
  );
}

// RNG factory
export function createSeededRNG(seed) {
  return new RNG(seed);
}
