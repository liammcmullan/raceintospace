import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, copyFileSync } from 'node:fs';
import { resolve, dirname, basename, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, '../..');
const publicAssets = resolve(__dirname, '../client/public/assets');

const musicOut = resolve(publicAssets, 'audio/music');
const sfxOut = resolve(publicAssets, 'audio/sfx');
const photosOut = resolve(publicAssets, 'photos');

mkdirSync(musicOut, { recursive: true });
mkdirSync(sfxOut, { recursive: true });
mkdirSync(photosOut, { recursive: true });

function transcodeAudio(src, dst) {
  if (!existsSync(src)) {
    console.warn(`[transcode-media] Missing source: ${src}`);
    return;
  }
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-hide_banner',
      '-loglevel',
      'error',
      '-i',
      src,
      '-af',
      'loudnorm=I=-16:TP=-1.5:LRA=11',
      '-c:a',
      'libmp3lame',
      '-b:a',
      '160k',
      dst,
    ],
    { stdio: 'inherit' }
  );
}

// 1. Custom Hero Music from /audio/
const heroTracks = [
  ['Race Into Space - Intro Music.mp3', 'intro.mp3'],
  ['Race Into Space - Ending Music.mp3', 'ending.mp3'],
];
for (const [srcName, dstName] of heroTracks) {
  const src = resolve(repoRoot, 'audio', srcName);
  const dst = resolve(musicOut, dstName);
  transcodeAudio(src, dst);
  console.log(`[transcode-media] Normalized hero track -> ${dstName}`);
}

// 1b. Classic Stereo Soundtrack from /public/data/audio/music/
const classicMusicDir = resolve(repoRoot, 'public/data/audio/music');
const classicMap = {
  'usport2.ogg': 'usport.mp3',
  'svport2.ogg': 'svport.mp3',
  'r&d.ogg': 'rd.mp3',
  'assembly.ogg': 'assembly.mp3',
  'asttrng.ogg': 'asttrng.mp3',
  'future.ogg': 'future.mp3',
  'history.ogg': 'history.mp3',
  'intel.ogg': 'intel.mp3',
  'liftoff.ogg': 'liftoff.mp3',
  'success.ogg': 'success.mp3',
  'unsucc.ogg': 'unsucc.mp3',
  'victory.ogg': 'victory.mp3',
};
if (existsSync(classicMusicDir)) {
  let count = 0;
  for (const [srcName, dstName] of Object.entries(classicMap)) {
    const src = resolve(classicMusicDir, srcName);
    if (existsSync(src)) {
      transcodeAudio(src, resolve(musicOut, dstName));
      count++;
    }
  }
  console.log(`[transcode-media] Transcoded & normalized ${count} soundtrack tracks from public/data/audio/music/`);
}

// 2. Ambient Spaceport & Launch SFX from /data/audio/sounds/
const soundsDir = resolve(repoRoot, 'data/audio/sounds');
if (existsSync(soundsDir)) {
  const files = readdirSync(soundsDir).filter((f) => extname(f).toLowerCase() === '.ogg' && !f.startsWith('._'));
  for (const file of files) {
    const src = resolve(soundsDir, file);
    const dst = resolve(sfxOut, `${basename(file, '.ogg')}.mp3`);
    transcodeAudio(src, dst);
  }
  console.log(`[transcode-media] Remastered ${files.length} sound effects from data/audio/sounds/`);
}

// 3. Custom Lunar EVA Photos from /photos/
const photosDir = resolve(repoRoot, 'photos');
if (existsSync(photosDir)) {
  const photos = readdirSync(photosDir).filter(
    (f) => /\.(jpg|jpeg|png|webp)$/i.test(f) && !f.startsWith('._')
  );
  for (const photo of photos) {
    copyFileSync(resolve(photosDir, photo), resolve(photosOut, photo));
  }
  console.log(`[transcode-media] Copied ${photos.length} custom photos from photos/`);
}

// 4. Archival Mission Video Clips (Theora OGG -> H.264 MP4 for Mission Control CRT PiP)
const videoOut = resolve(publicAssets, 'video/mission');
mkdirSync(videoOut, { recursive: true });
const archivalClips = {
  'prel_01.ogg': 'liftoff_usa.mp4',
  'asea_01.ogg': 'liftoff_ussr.mp4',
  'expl_01.ogg': 'satellite_usa.mp4',
  'dsat_01.ogg': 'satellite_ussr.mp4',
  'burn_08.ogg': 'burn.mp4',
  'caps_01.ogg': 'orbit.mp4',
  'apol_01.ogg': 'lunar.mp4',
  'alas_02.ogg': 'lunar_surface.mp4',
  'reco_01.ogg': 'recovery.mp4',
  'blow_02.ogg': 'failure.mp4',
};
const videoSrcDir = resolve(repoRoot, 'data/video/mission');
let vidCount = 0;
for (const [srcName, dstName] of Object.entries(archivalClips)) {
  const src = resolve(videoSrcDir, srcName);
  const dst = resolve(videoOut, dstName);
  if (!existsSync(src)) continue;
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-hide_banner',
      '-loglevel',
      'error',
      '-i',
      src,
      '-an',
      '-c:v',
      'libx264',
      '-preset',
      'fast',
      '-crf',
      '24',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      dst,
    ],
    { stdio: 'inherit' }
  );
  vidCount++;
}
console.log(`[transcode-media] Transcoded ${vidCount} archival mission video clips to MP4`);
