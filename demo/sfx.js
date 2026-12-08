/* demo/sfx.js — 시연 영상 효과음 합성 + 오디오 트랙 생성
 *
 * 외부 음원 없이 코드로 소리를 만든다(저작권 걱정 없음).
 * renderTrack(events, duration)은 이벤트 시각에 효과음을 얹은 WAV(Buffer)를 돌려준다.
 * 이벤트: { t: 초, kind: 'tap' | 'key' | 'notify' | 'success' | 'nudge' | 'toast' | 'intro' | 'outro' }
 */
const SR = 44100;

/* 감쇠하는 사인파 여러 개를 더해 종소리 같은 음을 만든다 */
function tone(dur, parts) {
  const n = Math.round(dur * SR), out = new Float32Array(n);
  for (const p of parts) {
    const start = Math.round((p.at || 0) * SR);
    for (let i = start; i < n; i++) {
      const t = (i - start) / SR;
      const attack = Math.min(1, t / (p.attack || 0.004));
      const f = p.f + (p.sweep || 0) * t;            // 주파수 미끄러짐(뿅 소리)
      out[i] += (p.v || 1) * attack * Math.exp(-(p.decay || 8) * t) * (
        Math.sin(2 * Math.PI * f * t) + (p.h2 || 0) * Math.sin(4 * Math.PI * f * t) + (p.h3 || 0) * Math.sin(6 * Math.PI * f * t));
    }
  }
  return out;
}
/* 짧은 잡음 딸깍 (키 입력) */
function tick(dur, v, decay) {
  const n = Math.round(dur * SR), out = new Float32Array(n); let prev = 0, seed = 7;
  for (let i = 0; i < n; i++) {
    seed = (seed * 16807) % 2147483647; const w = seed / 2147483647 * 2 - 1;
    const hp = w - prev; prev = w;                     // 고역만 남겨 가볍게
    out[i] = v * hp * Math.exp(-decay * i / SR);
  }
  return out;
}

const C6 = 1046.5, E6 = 1318.5, G6 = 1568, A6 = 1760, C7 = 2093, C5 = 523.25, E5 = 659.25, G5 = 784;
const SFX = {
  tap: tone(0.09, [{ f: 1150, sweep: -2500, decay: 55, v: 0.38, h2: 0.25 }]),
  key: tick(0.03, 0.11, 260),
  notify: tone(0.9, [{ f: E6, decay: 7, v: 0.32, h2: 0.3, h3: 0.1 }, { at: 0.13, f: A6, decay: 5.5, v: 0.32, h2: 0.3, h3: 0.1 }]),
  success: tone(0.9, [{ f: C6, decay: 9, v: 0.26, h2: 0.25 }, { at: 0.08, f: E6, decay: 9, v: 0.26, h2: 0.25 }, { at: 0.16, f: G6, decay: 5, v: 0.3, h2: 0.25 }]),
  nudge: tone(0.3, [{ f: 420, sweep: 2600, decay: 14, v: 0.45, h2: 0.2 }, { at: 0.1, f: 900, sweep: 1500, decay: 18, v: 0.3 }]),
  toast: tone(0.25, [{ f: 880, sweep: 900, decay: 20, v: 0.25, h2: 0.15 }]),
  intro: tone(1.8, [{ f: C5, decay: 3, v: 0.22, h2: 0.3, attack: 0.01 }, { at: 0.12, f: E5, decay: 3, v: 0.22, h2: 0.3, attack: 0.01 },
    { at: 0.24, f: G5, decay: 3, v: 0.22, h2: 0.3, attack: 0.01 }, { at: 0.36, f: C6, decay: 2.2, v: 0.26, h2: 0.3, attack: 0.01 }]),
  outro: tone(2.6, [{ f: C5, decay: 1.6, v: 0.18, h2: 0.3, attack: 0.02 }, { f: E5, decay: 1.6, v: 0.16, h2: 0.3, attack: 0.02 },
    { f: G5, decay: 1.6, v: 0.16, h2: 0.3, attack: 0.02 }, { at: 0.18, f: C6, decay: 1.8, v: 0.2, h2: 0.2, attack: 0.02 }, { at: 0.3, f: C7, decay: 2.5, v: 0.08, attack: 0.02 }])
};

function renderTrack(events, duration) {
  const n = Math.ceil(duration * SR), mix = new Float32Array(n);
  for (const e of events) {
    const s = SFX[e.kind]; if (!s) continue;
    const off = Math.round(e.t * SR);
    for (let i = 0; i < s.length && off + i < n; i++) if (off + i >= 0) mix[off + i] += s[i];
  }
  // 겹쳐도 찢어지지 않게 부드럽게 눌러 준다
  const pcm = Buffer.alloc(n * 2);
  for (let i = 0; i < n; i++) pcm.writeInt16LE(Math.round(Math.tanh(mix[i] * 1.1) * 0.85 * 32767), i * 2);
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8); h.write('fmt ', 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(SR, 24);
  h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

module.exports = { renderTrack, SFX_KINDS: Object.keys(SFX) };

/* 단독 실행: 효과음 미리듣기 파일 만들기 → node demo/sfx.js demo/out/sfx-preview.wav */
if (require.main === module) {
  const out = process.argv[2] || 'sfx-preview.wav';
  const ev = Object.keys(SFX).map((kind, i) => ({ t: 0.3 + i * 1.4, kind }));
  require('fs').writeFileSync(out, renderTrack(ev, ev.length * 1.4 + 2));
  console.log('미리듣기:', out, ev.map(e => e.kind).join(' → '));
}
