import * as THREE from 'three';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createBrushedMetalTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c8cdd4';
  ctx.fillRect(0, 0, 512, 512);

  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let y = 0; y < 512; y++) {
    const v = Math.floor(188 + (rand() - 0.5) * 26);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(0, y, 512, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createDriveBayTexture(numStr, activeLed = false) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 768;
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 256, 768);
  grad.addColorStop(0, '#d6dbe2');
  grad.addColorStop(0.45, '#bcc3cc');
  grad.addColorStop(1, '#9ca4b0');
  ctx.fillStyle = grad;
  roundRect(ctx, 6, 6, 244, 756, 18);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 3;
  roundRect(ctx, 8, 8, 240, 752, 16);
  ctx.stroke();

  ctx.save();
  ctx.translate(128, 215);
  ctx.scale(0.76, 1.18);
  ctx.fillStyle = '#3a4048';
  ctx.font = '800 112px "SF Pro Display", "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(numStr, 0, 0);
  ctx.restore();

  ctx.beginPath();
  ctx.arc(128, 578, 5, 0, Math.PI * 2);
  ctx.fillStyle = activeLed ? '#00e5a8' : '#7fe7ff';
  ctx.fill();
  if (activeLed) {
    ctx.beginPath();
    ctx.arc(128, 578, 13, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 229, 168, 0.28)';
    ctx.fill();
  }

  ctx.beginPath();
  ctx.arc(128, 635, 28, 0, Math.PI * 2);
  ctx.fillStyle = '#343941';
  ctx.fill();
  ctx.strokeStyle = '#68707c';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#181b20';
  roundRect(ctx, 124, 619, 8, 32, 3);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createNasScreenTexture(mode = 'ready') {
  const c = document.createElement('canvas');
  c.width = 360;
  c.height = 960;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#07090f';
  roundRect(ctx, 0, 0, 360, 960, 36);
  ctx.fill();

  ctx.save();
  roundRect(ctx, 8, 8, 344, 944, 30);
  ctx.clip();

  const ribbonGrad = ctx.createLinearGradient(20, 920, 340, 440);
  if (mode === 'pass') {
    ribbonGrad.addColorStop(0, '#006e52');
    ribbonGrad.addColorStop(0.5, '#00c48f');
    ribbonGrad.addColorStop(1, '#00e5a8');
  } else {
    ribbonGrad.addColorStop(0, '#1e5bff');
    ribbonGrad.addColorStop(0.32, '#8b2cff');
    ribbonGrad.addColorStop(0.64, '#ff2e93');
    ribbonGrad.addColorStop(0.88, '#ffb800');
    ribbonGrad.addColorStop(1, '#00e5a8');
  }

  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(-20, 940 - i * 28);
    ctx.bezierCurveTo(110, 860 - i * 42, 220, 680 - i * 26, 390, 460 + i * 22);
    ctx.lineWidth = 28 - i * 3;
    ctx.strokeStyle = ribbonGrad;
    ctx.globalAlpha = 0.85 - i * 0.1;
    ctx.stroke();
  }
  ctx.restore();

  if (mode === 'pass') {
    ctx.fillStyle = '#00e5a8';
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('STATIC-PASS', 180, 175);

    ctx.beginPath();
    ctx.arc(180, 295, 58, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 229, 168, 0.2)';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#00e5a8';
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 62px sans-serif';
    ctx.fillText('✓', 180, 317);

    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillStyle = '#00e5a8';
    ctx.fillText('0 ERR · 0 WARN', 180, 405);
    ctx.fillStyle = '#c8d6e6';
    ctx.fillText('READ-ONLY SAFE', 180, 442);
  } else {
    ctx.fillStyle = 'rgba(235, 242, 255, 0.78)';
    ctx.font = '500 26px "SF Pro Display", -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Uliya AI Ready', 180, 175);

    ctx.fillStyle = '#ffffff';
    ctx.font = '300 98px "SF Pro Display", -apple-system, sans-serif';
    ctx.fillText('09:15', 180, 275);

    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(96, 385, 36, -Math.PI * 0.5, Math.PI * 0.85);
    ctx.strokeStyle = '#00e5a8';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(96, 385, 36, Math.PI * 0.85, Math.PI * 1.5);
    ctx.strokeStyle = '#e040fb';
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillStyle = '#00e5a8';
    ctx.fillText('NPU  ACTIVE', 156, 364);
    ctx.fillStyle = '#d5deeb';
    ctx.fillText('READ ONLY', 156, 394);
    ctx.fillStyle = '#93a4bc';
    ctx.fillText('9 ALBUMS', 156, 424);
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 3;
  roundRect(ctx, 6, 6, 348, 948, 32);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createChassisBottomStripTexture() {
  const c = document.createElement('canvas');
  c.width = 1600;
  c.height = 180;
  const ctx = c.getContext('2d');

  ctx.clearRect(0, 0, 1600, 180);

  ctx.fillStyle = '#3d434c';
  ctx.font = '800 44px "SF Pro Display", "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.letterSpacing = '4px';
  ctx.fillText('UGREEN', 690, 56);

  ctx.strokeStyle = '#555d68';
  ctx.lineWidth = 3;
  roundRect(ctx, 130, 96, 56, 42, 8);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(158, 117, 10, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 7; i++) {
    const lx = 240 + i * 48;
    ctx.beginPath();
    ctx.arc(lx, 105, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#7ce8ff';
    ctx.fill();
    ctx.fillStyle = 'rgba(124, 232, 255, 0.28)';
    ctx.beginPath();
    ctx.arc(lx, 105, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#4c5460';
    ctx.font = '700 11px monospace';
    ctx.fillText(i === 0 ? 'LAN' : `D0${i}`, lx, 134);
  }

  ctx.fillStyle = '#1b1f26';
  roundRect(ctx, 920, 108, 115, 14, 4);
  ctx.fill();
  ctx.fillStyle = '#4c5460';
  ctx.font = '600 14px sans-serif';
  ctx.fillText('SD', 977, 144);

  roundRect(ctx, 1085, 105, 48, 20, 10);
  ctx.fillStyle = '#1b1f26';
  ctx.fill();
  roundRect(ctx, 1175, 105, 48, 20, 10);
  ctx.fill();

  roundRect(ctx, 1270, 98, 74, 34, 5);
  ctx.fillStyle = '#161a20';
  ctx.fill();
  ctx.fillStyle = '#1a66cc';
  ctx.fillRect(1278, 105, 58, 13);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGlowOrbTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 124);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.18, 'rgba(255,255,255,0.85)');
  g.addColorStop(0.48, 'rgba(255,255,255,0.22)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createExplodedLayerTexture({ index, en, zh, accent = '#00e5a8', kind }) {
  const c = document.createElement('canvas');
  c.width = 760;
  c.height = 1080;
  const ctx = c.getContext('2d');

  ctx.fillStyle = 'rgba(7, 12, 18, 0.84)';
  roundRect(ctx, 14, 14, 732, 1052, 42);
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  roundRect(ctx, 14, 14, 732, 1052, 42);
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.fillText(`0${index} · ${en}`, 58, 86);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 58px "PingFang SC", sans-serif';
  ctx.fillText(zh, 58, 160);

  ctx.strokeStyle = 'rgba(240, 250, 255, 0.88)';
  ctx.lineWidth = 3.5;

  if (kind === 'photos') {
    const boxes = [
      [88, 265, 260, 200, true],
      [392, 265, 260, 200, true],
      [88, 505, 260, 200, false],
      [392, 505, 260, 200, false],
    ];
    boxes.forEach(([x, y, w, h, picked]) => {
      ctx.setLineDash(picked ? [] : [10, 8]);
      ctx.strokeStyle = picked ? accent : 'rgba(180, 205, 230, 0.45)';
      roundRect(ctx, x, y, w, h, 20);
      ctx.stroke();
      if (picked) {
        ctx.fillStyle = 'rgba(0, 229, 168, 0.18)';
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(x + 30, y + 155);
        ctx.lineTo(x + 105, y + 75);
        ctx.lineTo(x + 170, y + 130);
        ctx.lineTo(x + 225, y + 90);
        ctx.stroke();
      }
    });
    ctx.setLineDash([]);
    ctx.fillStyle = accent;
    ctx.font = '700 26px "JetBrains Mono", "PingFang SC", sans-serif';
    ctx.fillText('✓ EXIF 全扫 · 抽样 2 张看画面', 88, 785);
  } else if (kind === 'review') {
    roundRect(ctx, 92, 265, 576, 455, 26);
    ctx.stroke();
    for (let r = 0; r < 5; r++) {
      const y = 345 + r * 72;
      if (r === 1 || r === 3) {
        ctx.fillStyle = 'rgba(245, 166, 35, 0.26)';
        roundRect(ctx, 128, y - 22, 496, 44, 12);
        ctx.fill();
        ctx.fillStyle = '#f5a623';
      } else {
        ctx.fillStyle = 'rgba(215, 230, 245, 0.34)';
      }
      roundRect(ctx, 140, y - 6, r === 4 ? 300 : 460, 13, 6);
      ctx.fill();
    }
    ctx.fillStyle = '#f5a623';
    ctx.font = '700 26px "PingFang SC", sans-serif';
    ctx.fillText('★ 提取体力底线与午休偏好', 92, 790);
  } else if (kind === 'gate') {
    const startX = 105;
    const startY = 495;
    [
      [320, '#00e5a8', '触发比选'],
      [495, '#f5a623', '先问确认'],
      [670, '#7c8096', '旁路放行'],
    ].forEach(([endY, col, tag], i) => {
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.bezierCurveTo(285, startY, 320, endY, 505, endY);
      ctx.strokeStyle = col;
      ctx.lineWidth = i === 0 ? 5.5 : 3.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(515, endY, 12, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.font = '700 24px "PingFang SC", sans-serif';
      ctx.fillText(tag, 542, endY + 8);
    });
  } else if (kind === 'agents') {
    ctx.strokeStyle = accent;
    ctx.beginPath();
    ctx.arc(380, 495, 165, 0, Math.PI * 2);
    ctx.setLineDash([12, 10]);
    ctx.stroke();
    ctx.setLineDash([]);
    [
      [380, 330, 'PHOTO'],
      [230, 585, 'FILE'],
      [530, 585, 'DOC'],
    ].forEach(([nx, ny, lbl]) => {
      ctx.fillStyle = '#111e2a';
      roundRect(ctx, nx - 82, ny - 38, 164, 76, 18);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 24px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(lbl, nx, ny + 8);
    });
    ctx.fillStyle = '#f5a623';
    ctx.font = '800 28px "JetBrains Mono", monospace';
    ctx.fillText('🔒 READ-ONLY', 380, 502);
    ctx.textAlign = 'left';
  } else {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4.5;
    ctx.strokeRect(145, 295, 470, 410);
    ctx.beginPath();
    ctx.moveTo(185, 635);
    ctx.bezierCurveTo(295, 605, 415, 435, 575, 355);
    ctx.stroke();
    [
      [195, 628, 'D1 抵达短走'],
      [385, 492, 'D2 主活动+午休'],
      [568, 358, 'D3 从容返程'],
    ].forEach(([px, py, d]) => {
      ctx.fillStyle = '#070c12';
      ctx.fillRect(px - 12, py - 12, 24, 24);
      ctx.strokeStyle = '#ffffff';
      ctx.strokeRect(px - 12, py - 12, 24, 24);
      ctx.fillStyle = accent;
      ctx.font = '700 23px "PingFang SC", sans-serif';
      ctx.fillText(d, px - 58, py - 24);
    });
  }

  ctx.fillStyle = 'rgba(200, 218, 235, 0.5)';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText(`STAGE 0${index} / 05`, 58, 995);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Clean, zero-overlap 3D Router Lane Card for Act 04!
 * Each lane cleanly shows: [Input Intent] ──(Optical Gate Node)──▶ [Outcome Action]
 */
export function createRouterLaneTexture({
  code,
  inputQuote,
  gateTag,
  outcomeTitle,
  outcomeSub,
  accent,
  state = 'idle',
}) {
  const c = document.createElement('canvas');
  c.width = 1120;
  c.height = 230;
  const ctx = c.getContext('2d');

  const isActive = state === 'active';
  const isLit = state === 'active' || state === 'done';

  // Outer sleek dark frosted plate
  ctx.fillStyle = isActive
    ? 'rgba(13, 23, 34, 0.96)'
    : isLit
      ? 'rgba(11, 18, 27, 0.90)'
      : 'rgba(9, 13, 19, 0.72)';
  roundRect(ctx, 6, 6, 1108, 218, 32);
  ctx.fill();

  ctx.save();
  ctx.globalAlpha = isActive ? 1.0 : isLit ? 0.62 : 1.0;
  ctx.strokeStyle = isLit ? accent : 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = isActive ? 4.5 : isLit ? 3 : 2;
  roundRect(ctx, 6, 6, 1108, 218, 32);
  ctx.stroke();
  ctx.restore();

  // Left accent bar
  ctx.fillStyle = isLit ? accent : 'rgba(255, 255, 255, 0.16)';
  roundRect(ctx, 24, 42, 6, 146, 3);
  ctx.fill();

  // Left block: User request input
  ctx.fillStyle = isLit ? accent : '#6e8299';
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillText(code, 48, 68);

  ctx.fillStyle = isLit ? '#ffffff' : '#96a9be';
  ctx.font = '700 27px "PingFang SC", sans-serif';
  ctx.fillText(inputQuote, 48, 128);

  ctx.fillStyle = isLit ? 'rgba(210, 226, 242, 0.66)' : 'rgba(145, 165, 185, 0.44)';
  ctx.font = '500 19px "PingFang SC", sans-serif';
  ctx.fillText(
    code.includes('01')
      ? '目的地未定 + 指定相册范围'
      : code.includes('02')
        ? '目的地已定 · 存在行程意图'
        : '纯文件检索 · 无出游规划意图',
    48,
    172
  );

  // Connecting optical trace line in the middle (x: 458 -> 672)
  ctx.beginPath();
  ctx.moveTo(458, 115);
  ctx.lineTo(672, 115);
  ctx.strokeStyle = isLit ? accent : 'rgba(255,255,255,0.16)';
  ctx.lineWidth = isActive ? 4.5 : 2.5;
  ctx.setLineDash(code.includes('03') ? [10, 8] : []);
  ctx.stroke();
  ctx.setLineDash([]);

  // Arrowhead entering right box
  ctx.beginPath();
  ctx.moveTo(674, 115);
  ctx.lineTo(660, 106);
  ctx.lineTo(660, 124);
  ctx.closePath();
  ctx.fillStyle = isLit ? accent : 'rgba(255,255,255,0.22)';
  ctx.fill();

  // Center Gate Pill sitting cleanly on the trace
  ctx.fillStyle = '#080c12';
  roundRect(ctx, 494, 84, 142, 62, 31);
  ctx.fill();
  ctx.strokeStyle = isLit ? accent : 'rgba(255,255,255,0.22)';
  ctx.lineWidth = isActive ? 3.5 : 2.5;
  ctx.stroke();

  ctx.fillStyle = isLit ? accent : '#8ca0b6';
  ctx.font = '800 22px "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(gateTag, 565, 123);
  ctx.textAlign = 'left';

  // Right block: Resulting system action box (x: 684 -> 1086)
  ctx.fillStyle = isActive
    ? 'rgba(255,255,255,0.07)'
    : isLit
      ? 'rgba(255,255,255,0.04)'
      : 'rgba(255,255,255,0.02)';
  roundRect(ctx, 684, 32, 402, 166, 22);
  ctx.fill();
  ctx.strokeStyle = isLit ? accent : 'rgba(255,255,255,0.08)';
  ctx.lineWidth = isActive ? 2.8 : 1.8;
  ctx.stroke();

  ctx.fillStyle = isLit ? accent : '#9fb2c7';
  ctx.font = '800 28px "PingFang SC", sans-serif';
  ctx.fillText(outcomeTitle, 712, 98);

  ctx.fillStyle = isLit ? '#dbe7f5' : '#6f8298';
  ctx.font = '500 22px "PingFang SC", sans-serif';
  ctx.fillText(outcomeSub, 712, 148);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPodLabelTexture(icon, text, accent = '#00e5a8') {
  const c = document.createElement('canvas');
  c.width = 480;
  c.height = 110;
  const ctx = c.getContext('2d');

  ctx.fillStyle = 'rgba(10, 15, 22, 0.94)';
  roundRect(ctx, 6, 6, 468, 98, 49);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3.5;
  roundRect(ctx, 6, 6, 468, 98, 49);
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.font = '700 32px "PingFang SC", sans-serif';
  ctx.fillText(icon, 32, 66);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 28px "PingFang SC", sans-serif';
  ctx.fillText(text, 86, 65);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMiniPhotoTileTexture(img, exifTag, sampled = false) {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 260;
  const ctx = c.getContext('2d');

  ctx.fillStyle = sampled ? '#102422' : '#0e131b';
  roundRect(ctx, 6, 6, 308, 248, 20);
  ctx.fill();

  ctx.strokeStyle = sampled ? '#00e5a8' : 'rgba(255,255,255,0.18)';
  ctx.lineWidth = sampled ? 5 : 2;
  roundRect(ctx, 6, 6, 308, 248, 20);
  ctx.stroke();

  if (img) {
    ctx.save();
    roundRect(ctx, 18, 18, 284, 174, 12);
    ctx.clip();
    const ia = img.width / img.height;
    const dw = 174 * ia;
    ctx.drawImage(img, 18 - (dw - 284) * 0.5, 18, dw, 174);
    ctx.restore();
  }

  ctx.fillStyle = sampled ? '#00e5a8' : '#8ea2b8';
  ctx.font = '700 20px "JetBrains Mono", "PingFang SC", sans-serif';
  ctx.fillText(sampled ? `✓ 已看画面 · ${exifTag}` : `EXIF · ${exifTag}`, 22, 228);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createDocFolioTexture(filename, tag, picked = false) {
  const c = document.createElement('canvas');
  c.width = 420;
  c.height = 500;
  const ctx = c.getContext('2d');

  ctx.fillStyle = picked ? '#18140b' : '#0e131b';
  roundRect(ctx, 8, 8, 404, 484, 28);
  ctx.fill();

  ctx.strokeStyle = picked ? '#f5a623' : 'rgba(255,255,255,0.2)';
  ctx.lineWidth = picked ? 5 : 2.5;
  roundRect(ctx, 8, 8, 404, 484, 28);
  ctx.stroke();

  ctx.fillStyle = picked ? '#f5a623' : '#8ea2b8';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText(tag, 36, 64);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 32px "PingFang SC", sans-serif';
  ctx.fillText(filename, 36, 122);

  for (let i = 0; i < 5; i++) {
    const y = 188 + i * 46;
    ctx.fillStyle = picked && (i === 1 || i === 2) ? 'rgba(245,166,35,0.45)' : 'rgba(255,255,255,0.12)';
    roundRect(ctx, 36, y, i === 4 ? 210 : 330, 14, 7);
    ctx.fill();
  }

  if (picked) {
    ctx.fillStyle = '#f5a623';
    roundRect(ctx, 36, 412, 348, 52, 14);
    ctx.fill();
    ctx.fillStyle = '#090c10';
    ctx.font = '800 24px "PingFang SC", sans-serif';
    ctx.fillText('✓ 用户确认读取', 102, 447);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Hexagonal-styled READ-ONLY Bay Shield (sized cleanly for Bays 01–06 without overflowing text!).
 */
export function createReadOnlyShieldTexture() {
  const c = document.createElement('canvas');
  c.width = 880;
  c.height = 520;
  const ctx = c.getContext('2d');

  // Beveled technical shield frame
  ctx.beginPath();
  ctx.moveTo(56, 16);
  ctx.lineTo(824, 16);
  ctx.lineTo(864, 56);
  ctx.lineTo(864, 464);
  ctx.lineTo(824, 504);
  ctx.lineTo(56, 504);
  ctx.lineTo(16, 464);
  ctx.lineTo(16, 56);
  ctx.closePath();

  ctx.fillStyle = 'rgba(0, 229, 168, 0.11)';
  ctx.fill();
  ctx.strokeStyle = '#00e5a8';
  ctx.lineWidth = 4.5;
  ctx.stroke();

  // 6 vertical bay lock dividers matching Bays 01..06
  ctx.strokeStyle = 'rgba(0, 229, 168, 0.25)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 6; i++) {
    const x = 16 + (848 / 6) * i;
    ctx.beginPath();
    ctx.moveTo(x, 24);
    ctx.lineTo(x, 496);
    ctx.stroke();
  }

  // Wide centered pill that fits the full text comfortably with generous padding!
  ctx.fillStyle = 'rgba(6, 13, 18, 0.95)';
  roundRect(ctx, 130, 196, 620, 128, 64);
  ctx.fill();
  ctx.strokeStyle = '#00e5a8';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#00e5a8';
  ctx.font = '800 36px "JetBrains Mono", "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🔒 READ-ONLY · 零修改保护', 440, 272);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTactileCardTexture({
  theme = 'light',
  headerTag,
  title,
  photoImg = null,
  lines = [],
  stampText = '',
  stampColor = '#00e5a8',
}) {
  const c = document.createElement('canvas');
  c.width = 800;
  c.height = 1020;
  const ctx = c.getContext('2d');

  const isLight = theme === 'light';
  ctx.fillStyle = isLight ? '#f4f5f7' : '#0f151e';
  roundRect(ctx, 10, 10, 780, 1000, 44);
  ctx.fill();

  ctx.strokeStyle = isLight ? 'rgba(0,0,0,0.08)' : stampColor;
  ctx.lineWidth = isLight ? 3 : 4;
  roundRect(ctx, 10, 10, 780, 1000, 44);
  ctx.stroke();

  ctx.fillStyle = isLight ? '#171a20' : 'rgba(255,255,255,0.06)';
  roundRect(ctx, 10, 10, 780, 118, 40);
  ctx.fill();
  ctx.fillRect(10, 80, 780, 48);

  ctx.fillStyle = isLight ? '#ffffff' : stampColor;
  ctx.font = '700 32px "PingFang SC", sans-serif';
  ctx.fillText(headerTag, 54, 82);

  let cursorY = 176;

  if (photoImg) {
    ctx.save();
    roundRect(ctx, 48, cursorY, 704, 430, 26);
    ctx.clip();
    const imgAspect = photoImg.width / photoImg.height;
    const boxAspect = 704 / 430;
    let dw = 704;
    let dh = 430;
    let dx = 48;
    let dy = cursorY;
    if (imgAspect > boxAspect) {
      dw = 430 * imgAspect;
      dx = 48 - (dw - 704) / 2;
    } else {
      dh = 704 / imgAspect;
      dy = cursorY - (dh - 430) / 2;
    }
    ctx.drawImage(photoImg, dx, dy, dw, dh);
    ctx.restore();
    cursorY += 478;
  }

  ctx.fillStyle = isLight ? '#12151a' : '#ffffff';
  ctx.font = '800 44px "PingFang SC", sans-serif';
  ctx.fillText(title, 54, cursorY + 26);
  cursorY += 76;

  lines.forEach((line, idx) => {
    ctx.fillStyle = isLight ? '#4b5563' : '#b7c6d8';
    ctx.font = `${idx === 0 ? '600' : '500'} 28px "PingFang SC", sans-serif`;
    ctx.fillText(line, 54, cursorY + idx * 54);
  });

  if (stampText) {
    ctx.fillStyle = isLight ? '#161920' : 'rgba(255,255,255,0.08)';
    roundRect(ctx, 48, 885, 704, 82, 22);
    ctx.fill();
    ctx.strokeStyle = stampColor;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = stampColor;
    ctx.font = '700 30px "JetBrains Mono", "PingFang SC", sans-serif';
    ctx.fillText(stampText, 78, 936);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBlueprintModuleTexture(kind, photoImg = null) {
  const c = document.createElement('canvas');
  if (kind === 'header') {
    c.width = 960;
    c.height = 210;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0e1620';
    roundRect(ctx, 6, 6, 948, 198, 28);
    ctx.fill();
    ctx.strokeStyle = '#00e5a8';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Primary badge (well-padded so text stays neatly inside!)
    ctx.fillStyle = 'rgba(0, 229, 168, 0.16)';
    roundRect(ctx, 28, 32, 442, 146, 20);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 229, 168, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#00e5a8';
    ctx.font = '800 30px "PingFang SC", sans-serif';
    ctx.fillText('★ 主推：千岛湖（游船+索道）', 48, 92);
    ctx.fillStyle = '#b8cadc';
    ctx.font = '500 22px "PingFang SC", sans-serif';
    ctx.fillText('⚖ 取舍：索道停运则只保留游船', 48, 144);

    // Backup badge with clean 30px gap
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    roundRect(ctx, 498, 32, 434, 146, 20);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 28px "PingFang SC", sans-serif';
    ctx.fillText('备选：苏州平地园林/金鸡湖', 520, 92);
    ctx.fillStyle = '#8fa3b8';
    ctx.font = '500 22px "PingFang SC", sans-serif';
    ctx.fillText('避开山风，需筛选无台阶路线', 520, 144);
  } else if (kind === 'timeline') {
    c.width = 960;
    c.height = 250;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0e1620';
    roundRect(ctx, 6, 6, 948, 238, 28);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 229, 168, 0.65)';
    ctx.lineWidth = 3;
    ctx.stroke();

    const days = [
      ['D1 抵达轻适应', '湖畔平路 15min', '#00e5a8', 36],
      ['D2 游船观景日', '12:30–15:00 回房午休', '#f5a623', 346],
      ['D3 自然醒返程', '附同片区雨天室内备选', '#00e5a8', 656],
    ];
    days.forEach(([d, sub, col, x]) => {
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      roundRect(ctx, x, 34, 270, 182, 20);
      ctx.fill();
      ctx.fillStyle = col;
      roundRect(ctx, x, 34, 270, 10, 5);
      ctx.fill();
      ctx.font = '800 28px "PingFang SC", sans-serif';
      ctx.fillText(d, x + 22, 98);
      ctx.fillStyle = '#d4e2f0';
      ctx.font = '600 22px "PingFang SC", sans-serif';
      ctx.fillText(sub, x + 22, 156);
    });
  } else if (kind === 'evidence') {
    c.width = 465;
    c.height = 240;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0e1620';
    roundRect(ctx, 6, 6, 453, 228, 26);
    ctx.fill();
    ctx.strokeStyle = '#00e5a8';
    ctx.lineWidth = 3;
    ctx.stroke();

    if (photoImg) {
      ctx.save();
      roundRect(ctx, 26, 30, 150, 180, 16);
      ctx.clip();
      ctx.drawImage(photoImg, 0, 30, 240, 180);
      ctx.restore();
    }
    ctx.fillStyle = '#00e5a8';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText('✓ PROVENANCE', 198, 72);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 26px "PingFang SC", sans-serif';
    ctx.fillText('073915.jpg 已看画面', 198, 122);
    ctx.fillStyle = '#9bb0c6';
    ctx.font = '500 22px "PingFang SC", sans-serif';
    ctx.fillText('旅行复盘 第 2、6 条', 198, 170);
  } else {
    c.width = 465;
    c.height = 240;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#17130b';
    roundRect(ctx, 6, 6, 453, 228, 26);
    ctx.fill();
    ctx.setLineDash([12, 8]);
    ctx.strokeStyle = '#f5a623';
    ctx.lineWidth = 3.5;
    roundRect(ctx, 6, 6, 453, 228, 26);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#f5a623';
    ctx.font = '800 26px "PingFang SC", sans-serif';
    ctx.fillText('? 出发前待核实清单', 32, 64);
    ctx.fillStyle = '#e5ebf3';
    ctx.font = '500 23px "PingFang SC", sans-serif';
    ctx.fillText('· 自驾车程与码头台阶', 32, 118);
    ctx.fillText('· 索道运营状态与票价', 32, 162);
    ctx.fillText('· 出行当日风力与天气', 32, 204);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBreakerShieldTexture() {
  const c = document.createElement('canvas');
  c.width = 520;
  c.height = 520;
  const ctx = c.getContext('2d');

  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    const x = 260 + 235 * Math.cos(a);
    const y = 260 + 235 * Math.sin(a);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(42, 8, 14, 0.92)';
  ctx.fill();
  ctx.strokeStyle = '#ff4d5a';
  ctx.lineWidth = 8;
  ctx.stroke();

  ctx.fillStyle = '#ff4d5a';
  ctx.font = '900 76px "JetBrains Mono", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HALT', 260, 238);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 32px "PingFang SC", sans-serif';
  ctx.fillText('相册不存在 · 诚实停步', 260, 305);

  ctx.fillStyle = '#ff9aa2';
  ctx.font = '600 22px "PingFang SC", sans-serif';
  ctx.fillText('绝不越界扫描其他目录', 260, 355);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
