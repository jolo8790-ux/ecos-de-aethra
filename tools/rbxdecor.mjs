// Prepara una pieza de decorado para Roblox: centrada, base en y=0, lado mayor = 10 studs, texturas jpeg ≤1024.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { flatten, clearNodeTransform, getBounds, prune, dedup, textureCompress, transformMesh } from '@gltf-transform/functions';
import sharp from 'sharp';
import { mat4 } from 'gl-matrix';
const [, , inF, outF, id] = process.argv;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(inF); const root = doc.getRoot();
await doc.transform(flatten());
for (const n of root.listNodes()) if (n.getMesh()) clearNodeTransform(n);
const scene = root.listScenes()[0]; const b = getBounds(scene);
const sz = [0, 1, 2].map(i => b.max[i] - b.min[i]); const k = 10 / Math.max(...sz);
const M = mat4.create(); mat4.scale(M, M, [k, k, k]); mat4.translate(M, M, [-(b.min[0] + b.max[0]) / 2, -b.min[1], -(b.min[2] + b.max[2]) / 2]);
for (const m of root.listMeshes()) transformMesh(m, M);
let i = 0;
for (const node of root.listNodes()) if (node.getMesh()) { node.setName(`${id}_${++i}`); node.getMesh().setName(node.getName()); }
for (const m of root.listMaterials()) { m.setMetallicFactor(0); m.setRoughnessFactor(0.85); m.setName(id); }
await doc.transform(prune(), dedup(), textureCompress({ encoder: sharp, targetFormat: 'jpeg', resize: [1024, 1024], quality: 88 }));
await io.write(outF, doc);
console.log(id, 'ok');
