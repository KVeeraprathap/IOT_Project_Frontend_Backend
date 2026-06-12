import DxfParser from 'dxf-parser';
import fs from 'fs';

const parser = new DxfParser();
try {
  const fileContent = fs.readFileSync('./public/Existing_ED.dxf', 'utf-8');
  console.time('parse');
  const dxf = parser.parseSync(fileContent);
  console.timeEnd('parse');
  
  if (dxf && dxf.entities) {
    const layerCounts = {};
    dxf.entities.forEach(ent => {
      if (ent.type === 'LINE' || ent.type === 'LWPOLYLINE' || ent.type === 'POLYLINE') {
        layerCounts[ent.layer] = (layerCounts[ent.layer] || 0) + 1;
      }
    });

    console.log('Line/Polyline entities per layer:');
    Object.entries(layerCounts)
      .sort((a, b) => b[1] - a[1])
      .forEach(([layer, count]) => {
        console.log(`  - ${layer}: ${count}`);
      });
  }
} catch (e) {
  console.error(e);
}


