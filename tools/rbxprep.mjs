// Prepara un modelo de vehículo para Roblox: escala a studs (largo L metros × 3), frente hacia -Z,
// base en y=0, centrado; parte la malla si pasa de 19.000 triángulos; texturas jpeg ≤1024.
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { flatten, clearNodeTransform, getBounds, prune, dedup, textureCompress, transformMesh } from '@gltf-transform/functions';
import sharp from 'sharp';
import { mat4 } from 'gl-matrix';
const [, , inF, outF, id, L, S = '3'] = process.argv;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(inF);
const root = doc.getRoot();
// quitar texturas vacías
for (const t of root.listTextures()) if (!t.getImage() || t.getImage().length < 16) {
  for (const m of root.listMaterials()) { if (m.getNormalTexture() === t) m.setNormalTexture(null); if (m.getMetallicRoughnessTexture() === t) m.setMetallicRoughnessTexture(null); if (m.getOcclusionTexture() === t) m.setOcclusionTexture(null); if (m.getEmissiveTexture() === t) m.setEmissiveTexture(null); if (m.getBaseColorTexture() === t) m.setBaseColorTexture(null); }
  t.dispose();
}
await doc.transform(flatten());
for (const n of root.listNodes()) if (n.getMesh()) clearNodeTransform(n);
const scene = root.listScenes()[0];
const b = getBounds(scene);
const sz = [b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]];
const k = (+L > 0 ? +L / sz[2] : -L / sz[0]) * +S;
const cx = (b.min[0] + b.max[0]) / 2, cz = (b.min[2] + b.max[2]) / 2;
const M = mat4.create();
mat4.rotateY(M, M, Math.PI); // frente +z → -z
mat4.scale(M, M, [k, k, k]);
mat4.translate(M, M, [-cx, -b.min[1], -cz]);
for (const m of root.listMeshes()) transformMesh(m, M);
// partir mallas grandes en trozos por posición a lo largo del largo
const LIMIT = 19000;
for (const node of root.listNodes()) {
  const mesh = node.getMesh(); if (!mesh) continue;
  for (const prim of mesh.listPrimitives()) {
    const idx = prim.getIndices(); const pos = prim.getAttribute('POSITION');
    const n = idx.getCount() / 3; if (n <= LIMIT) continue;
    const parts = Math.ceil(n / LIMIT);
    const tris = []; const a = [0, 0, 0];
    for (let i = 0; i < n; i++) { let z = 0; for (let j = 0; j < 3; j++) { pos.getElement(idx.getScalar(i * 3 + j), a); z += a[2]; } tris.push([z, i]); }
    tris.sort((p, q) => p[0] - q[0]);
    for (let p = 0; p < parts; p++) {
      const slice = tris.slice(Math.floor(p * n / parts), Math.floor((p + 1) * n / parts));
      // vértices propios para cada trozo
      const map = new Map(); const attrs = prim.listSemantics();
      const newIdx = [];
      for (const [, ti] of slice) for (let j = 0; j < 3; j++) { const v = idx.getScalar(ti * 3 + j); if (!map.has(v)) map.set(v, map.size); newIdx.push(map.get(v)); }
      const np = doc.createPrimitive().setMaterial(prim.getMaterial());
      for (const sem of attrs) {
        const src = prim.getAttribute(sem); const es = src.getElementSize(); const arr = new Float32Array(map.size * es); const tmp = [];
        for (const [v, nv] of map) { src.getElement(v, tmp); for (let e = 0; e < es; e++) arr[nv * es + e] = tmp[e]; }
        np.setAttribute(sem, doc.createAccessor().setType(src.getType()).setArray(arr).setBuffer(root.listBuffers()[0]));
      }
      np.setIndices(doc.createAccessor().setType('SCALAR').setArray(map.size > 65535 ? new Uint32Array(newIdx) : new Uint16Array(newIdx)).setBuffer(root.listBuffers()[0]));
      const nm = doc.createMesh(`${id}_${p + 1}`).addPrimitive(np);
      scene.addChild(doc.createNode(`${id}_${p + 1}`).setMesh(nm));
    }
    mesh.removePrimitive(prim);
  }
  if (mesh.listPrimitives().length === 0) node.dispose();
}
let i = 0;
for (const node of root.listNodes()) if (node.getMesh()) { if (!/_\d+$/.test(node.getName())) node.setName(`${id}_${++i + 10}`); node.getMesh().setName(node.getName()); }
for (const m of root.listMaterials()) { m.setMetallicFactor(0.15); m.setRoughnessFactor(0.7); m.setName(id); }
await doc.transform(prune(), dedup(), textureCompress({ encoder: sharp, targetFormat: 'jpeg', resize: [1024, 1024], quality: 88 }));
const b2 = getBounds(scene);
await io.write(outF, doc);
const tris = root.listMeshes().map(m => m.listPrimitives().reduce((s, p) => s + p.getIndices().getCount() / 3, 0));
console.log(id, 'size', b2.max.map((v, j) => (v - b2.min[j]).toFixed(1)).join('x'), 'tris', tris.join('+'));
