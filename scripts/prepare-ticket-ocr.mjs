import {mkdir,copyFile,readdir} from 'node:fs/promises';
import {resolve} from 'node:path';
const output=resolve('public/ocr');await mkdir(output,{recursive:true});
await copyFile(resolve('node_modules/tesseract.js/dist/worker.min.js'),resolve(output,'worker.min.js'));
await copyFile(resolve('node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz'),resolve(output,'eng.traineddata.gz'));
for(const name of await readdir('node_modules/tesseract.js-core'))if(/lstm\.wasm(?:\.js)?$/.test(name))await copyFile(resolve('node_modules/tesseract.js-core',name),resolve(output,name));
await copyFile(resolve('node_modules/tesseract.js/LICENSE.md'),resolve(output,'TESSERACT-LICENSE.txt'));
await copyFile(resolve('node_modules/tesseract.js-core/LICENSE'),resolve(output,'CORE-LICENSE.txt'));
console.log('Ticket OCR assets ready at /ocr (same-origin worker, engine and language).');
