// A client-only fixture served by Playwright. It does not add an app route or bypass authentication.
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname,resolve} from 'node:path';
const require=createRequire(import.meta.url);
export async function accountMenuFixture(){
 const {build}=require(require.resolve('esbuild',{paths:[dirname(require.resolve('tsx'))]}));
 const source=`import React,{useState} from 'react';import{createRoot}from'react-dom/client';import AccountMenu from './components/account-menu';import SeasonalExperience from './components/seasonal-experience';import{ReadingPreferencesProvider}from'./components/reading-preferences';function Fixture(){const[message,setMessage]=useState('');return <ReadingPreferencesProvider><SeasonalExperience initial={{holiday:true,promotion:null}}><div className="app editorial statlane-next player-workspace"><header className="topbar"><span className="logo">STATLANE</span><div className="header-tools" style={{marginLeft:'auto'}}><AccountMenu name="Cuenta de prueba" onPreferences={()=>setMessage('Preferencias abiertas')}/></div></header><main style={{padding:24}}><p>Prueba visual · datos simulados</p><button type="button" className="button subtle" id="outside">Fuera del menú</button><p role="status">{message}</p></main></div></SeasonalExperience></ReadingPreferencesProvider>}createRoot(document.getElementById('fixture')).render(<Fixture/>);`;
 const bundle=await build({stdin:{contents:source,resolveDir:resolve('.'),sourcefile:'account-review.tsx',loader:'tsx'},bundle:true,write:false,format:'iife',platform:'browser',jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'},logLevel:'silent'});
 const layout=await readFile('app/layout.tsx','utf8'),styles=await Promise.all([...layout.matchAll(/import '\.\/(.+\.css)';/g)].map(([,file])=>readFile('app/'+file,'utf8')));
 return '<!doctype html><html lang="es" data-theme="dark"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+styles.join('\n').replace(/@import[^;]+;/g,'')+'</style></head><body data-design="studio"><div id="fixture"></div><script>'+bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')+'</script></body></html>';
}
