/* demo/mix.js — 녹화된 영상에 효과음·배경음악을 합친다 (다시 녹화할 필요 없음)
 *
 * 실행: npm run demo:mix   (npm run demo:record가 끝에 자동으로 호출한다)
 * 입력: demo/out/video-only.mp4, demo/out/events.json  (record.js가 만든다)
 *       demo/bgm.mp3  배경음악(선택). 저장소에 올리지 않는다(.gitignore). 음원 라이선스상 원본 재배포 금지.
 * 출력: demo/out/enppangi-demo.mp4
 *
 * 환경 변수
 *   BGM=경로      다른 배경음악 파일 사용, BGM=0이면 배경음악 없이
 *   BGM_VOL=0.22  배경음악 볼륨(원본 대비 배율)
 *   SFX=0         효과음 없이
 */
const fs = require('fs');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const ffmpeg = require('ffmpeg-static');
const { renderTrack } = require('./sfx');

const OUT = path.join(__dirname, 'out');

function durationOf(file) {
  const r = spawnSync(ffmpeg, ['-hide_banner', '-i', file], { encoding: 'utf8' });
  const m = /Duration: (\d+):(\d+):([\d.]+)/.exec(r.stderr);
  if (!m) throw new Error('길이를 읽지 못했어요: ' + file);
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

function mix() {
  const video = path.join(OUT, 'video-only.mp4'), evFile = path.join(OUT, 'events.json'), mp4 = path.join(OUT, 'enppangi-demo.mp4');
  if (!fs.existsSync(video) || !fs.existsSync(evFile)) throw new Error('먼저 npm run demo:record로 녹화해 주세요');
  const dur = durationOf(video), events = JSON.parse(fs.readFileSync(evFile, 'utf8'));
  const useSfx = process.env.SFX !== '0';
  const bgm = process.env.BGM === '0' ? null : (process.env.BGM || path.join(__dirname, 'bgm.mp3'));
  const useBgm = bgm && fs.existsSync(bgm), vol = Number(process.env.BGM_VOL || 0.22);

  const args = ['-y', '-loglevel', 'error', '-i', video], filters = [], mixIn = [];
  let n = 1;
  if (useSfx) {
    const wav = path.join(OUT, 'sfx.wav');
    fs.writeFileSync(wav, renderTrack(events, dur));
    args.push('-i', wav);
    filters.push(`[${n}:a]aformat=channel_layouts=stereo[sfx]`); mixIn.push('[sfx]'); n++;
  }
  if (useBgm) {
    // 곡이 영상보다 짧으면 끝과 처음을 3초 크로스페이드로 이어 붙여 늘린다.
    // 곡 끝의 조용한 꼬리(-35dB 이하)는 먼저 잘라낸다. 그대로 두면 이어 붙인 곳에서 소리가 끊긴다
    const len = durationOf(bgm), loops = Math.max(1, Math.ceil((dur + 3) / (len - 10)));
    for (let i = 0; i < loops; i++) {
      args.push('-i', bgm);
      filters.push(`[${n + i}:a]areverse,silenceremove=start_periods=1:start_threshold=-35dB:start_silence=0.2,areverse[t${i}]`);
    }
    let chain = '[t0]';
    for (let i = 1; i < loops; i++) { const o = `[b${i}]`; filters.push(`${chain}[t${i}]acrossfade=d=3${o}`); chain = o; }
    filters.push(`${chain}atrim=0:${dur.toFixed(3)},asetpts=N/SR/TB,afade=t=in:d=0.8,afade=t=out:st=${(dur - 3.5).toFixed(3)}:d=3.5,volume=${vol}[bgm]`);
    mixIn.push('[bgm]'); n += loops;
  }
  if (!mixIn.length) { fs.copyFileSync(video, mp4); console.log('소리 없이 완료:', mp4); return; }
  filters.push(`${mixIn.join('')}amix=inputs=${mixIn.length}:normalize=0:duration=first,alimiter=limit=0.95[a]`);
  args.push('-filter_complex', filters.join(';'), '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k',
    '-t', dur.toFixed(3), '-movflags', '+faststart', mp4);
  execFileSync(ffmpeg, args);
  fs.rmSync(path.join(OUT, 'sfx.wav'), { force: true });
  console.log(`소리 합치기: 효과음 ${useSfx ? events.length + '개' : '없음'}, 배경음악 ${useBgm ? path.basename(bgm) + ` (볼륨 ${vol})` : '없음'}`);
  console.log('완료:', mp4);
}

module.exports = { mix };
if (require.main === module) mix();
