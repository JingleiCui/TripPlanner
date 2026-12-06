import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire('/Users/cuijinglei/.npm/_npx/e058441c325e062a/node_modules/playwright-core/package.json');
const { chromium } = require('/Users/cuijinglei/.npm/_npx/e058441c325e062a/node_modules/playwright-core');

const FPS = 30;
const DURATION = 58.0;
const TOTAL_FRAMES = Math.round(FPS * DURATION); // 1740 frames
const AUDIO_PATH = '/Users/cuijinglei/PycharmProjects/trip-planner/demo-3d/public/assets/audio/promo-full.mp3';
const OUT_MP4 = '/Users/cuijinglei/PycharmProjects/trip-planner/docs/assets/trip-planner-promo.mp4';

fs.mkdirSync(path.dirname(OUT_MP4), { recursive: true });

async function main() {
  const t0 = Date.now();
  const browser = await chromium.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: [
      '--headless=new',
      '--use-angle=metal',
      '--enable-gpu',
      '--ignore-gpu-blocklist',
      '--hide-scrollbars',
      '--mute-audio',
    ],
  });

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => typeof window.__seek === 'function');

  // Switch to clean cinema frame (no playback scrubber bar) and pause realtime loop
  await page.evaluate(async () => {
    window.__setPaused(true);
    window.__setCleanMode(true);
    window.__seek(0);
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
  });
  await new Promise((r) => setTimeout(r, 250));

  const ff = spawn(
    'ffmpeg',
    [
      '-y',
      '-v', 'error',
      '-f', 'image2pipe',
      '-framerate', String(FPS),
      '-c:v', 'mjpeg',
      '-i', 'pipe:0',
      '-i', AUDIO_PATH,
      '-map', '0:v:0',
      '-map', '1:a:0',
      '-c:v', 'libx264',
      '-preset', 'fast',
      '-crf', '19',
      '-pix_fmt', 'yuv420p',
      '-color_primaries', 'bt709',
      '-color_trc', 'bt709',
      '-colorspace', 'bt709',
      '-c:a', 'aac',
      '-b:a', '192k',
      '-ar', '48000',
      '-shortest',
      '-movflags', '+faststart',
      OUT_MP4,
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] }
  );

  const cdp = await context.newCDPSession(page);

  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const sec = f / FPS;
    await page.evaluate((t) => window.__seek(t), sec);
    const { data } = await cdp.send('Page.captureScreenshot', {
      format: 'jpeg',
      quality: 92,
      optimizeForSpeed: true,
    });
    const buf = Buffer.from(data, 'base64');
    if (!ff.stdin.write(buf)) {
      await new Promise((res) => ff.stdin.once('drain', res));
    }
    if (f % 300 === 0 || f === TOTAL_FRAMES - 1) {
      console.log(`Rendered frame ${f + 1}/${TOTAL_FRAMES} (${((Date.now() - t0) / 1000).toFixed(1)}s elapsed)`);
    }
  }

  ff.stdin.end();
  await new Promise((resolve, reject) => {
    ff.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`))));
  });

  await browser.close();
  const stat = fs.statSync(OUT_MP4);
  console.log(`Export complete: ${OUT_MP4} (${(stat.size / (1024 * 1024)).toFixed(2)} MB in ${((Date.now() - t0) / 1000).toFixed(1)}s)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
