// Disposable client fixture: exercises real score updates without changing a live match.
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname,resolve} from 'node:path';
const require=createRequire(import.meta.url);
export async function visualFinishFixture(){
 const {build}=require(require.resolve('esbuild',{paths:[dirname(require.resolve('tsx'))]}));
 const contents=`import React,{useState}from'react';import{createRoot}from'react-dom/client';import AnimatedScore from'./components/animated-score';function Fixture(){const[a,setA]=useState(41),[b,setB]=useState(38),[tick,setTick]=useState(0);return <main><h1>Marcador de prueba aislado</h1><strong data-score="away"><AnimatedScore value={a}/></strong><span> – </span><strong data-score="home"><AnimatedScore value={b}/></strong><p>{tick}</p><button onClick={()=>setA(n=>n+2)}>Anotación visitante</button><button onClick={()=>setB(n=>n+3)}>Anotación local</button><button onClick={()=>setA(n=>n-1)}>Corrección</button><button onClick={()=>setTick(n=>n+1)}>Misma lectura</button></main>}createRoot(document.getElementById('fixture')).render(<Fixture/>);`;
 const bundle=await build({stdin:{contents,resolveDir:resolve('.'),sourcefile:'visual-finish-review.tsx',loader:'tsx'},bundle:true,write:false,format:'iife',platform:'browser',jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'},logLevel:'silent'});
 const layout=await readFile('app/layout.tsx','utf8'),styles=await Promise.all([...layout.matchAll(/import '\.\/(.+\.css)';/g)].map(([,file])=>readFile('app/'+file,'utf8')));
 return '<!doctype html><html lang="es" data-theme="dark"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+styles.join('\n').replace(/@import[^;]+;/g,'')+'</style></head><body data-design="studio"><div id="fixture"></div><script>'+bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')+'</script></body></html>';
}
