import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { mergeDocuments, unpartition, prune } from '@gltf-transform/functions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const [, , out, ...files] = process.argv;
const doc = await io.read(files[0]);
const scene = doc.getRoot().listScenes()[0];
const wrap = (sc, id, x) => { const g = doc.createNode(id).setTranslation([x, 0, 0]); for (const c of sc.listChildren()) { sc.removeChild(c); g.addChild(c); } scene.addChild(g); };
const id0 = files[0].split('/').pop().replace('.glb', '');
wrap(scene, id0, 0);
let x = 0;
for (const f of files.slice(1)) {
  x += 25; const id = f.split('/').pop().replace('.glb', '');
  const d2 = await io.read(f);
  const map = mergeDocuments(doc, d2);
  const sc2 = map.get(d2.getRoot().listScenes()[0]);
  const g = doc.createNode(id).setTranslation([x, 0, 0]);
  for (const c of sc2.listChildren()) { sc2.removeChild(c); g.addChild(c); }
  scene.addChild(g); sc2.dispose();
}
await doc.transform(unpartition(), prune());
await io.write(out, doc);
console.log('ok', scene.listChildren().map(n => n.getName()).join(','));
