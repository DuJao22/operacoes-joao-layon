import * as THREE from 'three';

export function createBrushedSteelTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Base dark gunmetal steel
  ctx.fillStyle = '#182028';
  ctx.fillRect(0, 0, size, size);

  // Subtle horizontal brushed metal streaks
  for (let i = 0; i < 1800; i++) {
    const y = Math.random() * size;
    const x = Math.random() * size;
    const len = 24 + Math.random() * 90;
    const alpha = 0.03 + Math.random() * 0.06;
    ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha * 1.4})`;
    ctx.fillRect(x, y, len, 1);
  }

  // Machined plate grid seams
  ctx.strokeStyle = 'rgba(7, 11, 14, 0.75)';
  ctx.lineWidth = 2;
  const step = 128;
  for (let p = step; p < size; p += step) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Fine calibration hairlines
  ctx.strokeStyle = 'rgba(20, 184, 166, 0.14)';
  ctx.lineWidth = 1;
  ctx.strokeRect(16, 16, size - 32, size - 32);

  // Corner rivet marks per plate cell
  ctx.fillStyle = '#0d1318';
  for (let gx = 0; gx < size; gx += step) {
    for (let gy = 0; gy < size; gy += step) {
      const offsets = [
        [10, 10],
        [step - 10, 10],
        [10, step - 10],
        [step - 10, step - 10],
      ];
      for (const [ox, oy] of offsets) {
        ctx.beginPath();
        ctx.arc(gx + ox, gy + oy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createConveyorBeltTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Vulcanized dark rubber base
  ctx.fillStyle = '#0f1419';
  ctx.fillRect(0, 0, w, h);

  // Fine rubber grain
  for (let i = 0; i < 1200; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.22)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Directional industrial chevrons (moving along +X)
  const cleatCount = 8;
  const cleatW = w / cleatCount;
  ctx.strokeStyle = '#222e39';
  ctx.lineWidth = 6;
  for (let i = -1; i <= cleatCount; i++) {
    const x = i * cleatW;
    ctx.beginPath();
    ctx.moveTo(x, 22);
    ctx.lineTo(x + cleatW * 0.42, h * 0.5);
    ctx.lineTo(x, h - 22);
    ctx.stroke();
  }

  // Edge safety guide lines (amber & teal industrial trim)
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 8, w, 5);
  ctx.fillStyle = '#14b8a6';
  ctx.fillRect(0, h - 13, w, 5);

  // Center track guide dashes
  ctx.fillStyle = 'rgba(245, 158, 11, 0.25)';
  for (let x = 12; x < w; x += 64) {
    ctx.fillRect(x, h / 2 - 2, 32, 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createCargoCrateTexture(
  accent: 'amber' | 'teal',
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1b242d';
  ctx.fillRect(0, 0, size, size);

  // Recessed panel
  ctx.strokeStyle = '#0c1116';
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 18, size - 36, size - 36);

  // Diagonal ribs
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 3;
  for (let x = 36; x < size - 36; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 36);
    ctx.lineTo(x, size - 36);
    ctx.stroke();
  }

  // Accent band
  ctx.fillStyle = accent === 'amber' ? '#f59e0b' : '#14b8a6';
  ctx.fillRect(24, size / 2 - 8, size - 48, 16);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createStationPlateTexture(
  numero: string,
  nomeCurto: string,
  accent: 'amber' | 'teal',
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const w = 512;
  const h = 160;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0c1218';
  ctx.fillRect(0, 0, w, h);

  // Metallic frame
  ctx.strokeStyle = accent === 'amber' ? '#f59e0b' : '#14b8a6';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, w - 12, h - 12);

  // Number block
  ctx.fillStyle = accent === 'amber' ? '#f59e0b' : '#14b8a6';
  ctx.fillRect(20, 24, 96, h - 48);

  ctx.fillStyle = '#070b0e';
  ctx.font = '700 54px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(numero, 68, h / 2 + 2);

  // Station name
  ctx.fillStyle = '#f1f5f9';
  ctx.font = '600 34px "Chakra Petch", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(nomeCurto.toUpperCase(), 138, h / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.1,
    size / 2,
    size / 2,
    size * 0.5,
  );
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.34)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
