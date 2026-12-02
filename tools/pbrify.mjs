// Da materiales PBR a los vehículos/karts: rugosidad y metal deducidos del color (pintura brillante,
// metal gris que refleja, goma mate) y relieve (normal) donde falte, a partir de la textura de color.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import sharp from 'sharp';
const [, , inF, outF] = process.argv;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(inF);
const done = new Map();
async function maps(tex) {
  if (done.has(tex)) return done.get(tex);
  const img = sharp(Buffer.from(tex.getImage()));
  const { data, info } = await img.clone().blur(1.2).raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, C = info.channels;
  const lumImg = await sharp(Buffer.from(tex.getImage())).greyscale().raw().toBuffer();
  const lumBlur = await sharp(Buffer.from(tex.getImage())).greyscale().blur(6).raw().toBuffer();
  const mr = Buffer.alloc(W * H * 3), nor = Buffer.alloc(W * H * 3); const hgt = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const r = data[i * C] / 255, g = data[i * C + 1] / 255, b = data[i * C + 2] / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx > 0 ? (mx - mn) / mx : 0, lum = 0.3 * r + 0.59 * g + 0.11 * b;
    let rough, metal;
    if (sat > 0.28) { rough = 0.36; metal = 0.04; }               // pintura
    else if (sat < 0.13 && lum > 0.55) { rough = 0.3; metal = 0.75; } // cromo / acero claro
    else if (sat < 0.13 && lum > 0.2) { rough = 0.48; metal = 0.5; } // metal gastado
    else if (lum <= 0.2) { rough = 0.82; metal = 0.02; }           // goma, sombras
    else { rough = 0.55; metal = 0.12; }
    mr[i * 3] = 255; mr[i * 3 + 1] = Math.round(rough * 255); mr[i * 3 + 2] = Math.round(metal * 255);
    hgt[i] = (lumImg[i] - lumBlur[i]) / 255;
  }
  const st = 4;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const h = (xx, yy) => hgt[Math.min(H - 1, Math.max(0, yy)) * W + Math.min(W - 1, Math.max(0, xx))];
    let nx = (h(x - 1, y) - h(x + 1, y)) * st, ny = (h(x, y - 1) - h(x, y + 1)) * st, nz = 1; const l = Math.hypot(nx, ny, nz); const o = (y * W + x) * 3;
    nor[o] = (nx / l * 0.5 + 0.5) * 255; nor[o + 1] = (ny / l * 0.5 + 0.5) * 255; nor[o + 2] = (nz / l * 0.5 + 0.5) * 255; }
  const jpg = (b) => sharp(b, { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: 88 }).toBuffer();
  const out = { mr: await jpg(mr), nor: await jpg(nor) }; done.set(tex, out); return out;
}
let n = 0;
for (const m of doc.getRoot().listMaterials()) {
  const base = m.getBaseColorTexture(); if (!base) continue;
  const t = await maps(base);
  m.setMetallicRoughnessTexture(doc.createTexture(m.getName() + '_mr').setImage(t.mr).setMimeType('image/jpeg'));
  if (!m.getNormalTexture()) m.setNormalTexture(doc.createTexture(m.getName() + '_n').setImage(t.nor).setMimeType('image/jpeg'));
  m.setMetallicFactor(1).setRoughnessFactor(1); n++;
}
await io.write(outF, doc);
console.log('materiales', n);
