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
