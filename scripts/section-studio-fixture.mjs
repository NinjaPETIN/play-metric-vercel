import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname,resolve} from 'node:path';
import {player} from './browser-fixtures.mjs';
const require=createRequire(import.meta.url);
export async function sectionStudioFixture(){
 const {build}=require(require.resolve('esbuild',{paths:[dirname(require.resolve('tsx'))]}));
 const players=Array.from({length:5},(_,i)=>({...player,id:String(2544+i),name:['LeBron James','Anthony Davis','Austin Reaves','Rui Hachimura','Gabe Vincent'][i],games:player.games.map(g=>({...g,team:'LAL',points:g.points+i,rebounds:g.rebounds+i,threes:g.threes+i}))}));
 const games=[{id:'other-team',date:'2026-12-26',home:'NYK',away:'BOS',homeScore:100,awayScore:95},...player.games.slice(0,6).map((g,i)=>({id:g.gameId,date:g.date,home:'LAL',away:'BOS',homeScore:110+i,awayScore:105}))];
 const source=`import React,{useState}from'react';import{createRoot}from'react-dom/client';import TeamOverview from'./components/team-overview';function Fixture(){const[selected,setSelected]=useState(''),[opened,setOpened]=useState('');return <main className="app statlane-next" style={{padding:'24px',maxWidth:1500,margin:'auto'}}><TeamOverview team="LAL" name="Los Angeles Lakers" players={${JSON.stringify(players)}} allPlayers={${JSON.stringify(players)}} competition="regular" season={2026} teamGames={${JSON.stringify(games)}} selectedGameId={selected} onSelectGame={g=>setSelected(g.id)} onOpen={p=>setOpened(p.name)}/><p role="status" aria-label="Selección de equipo">{selected}</p><p role="status" aria-label="Jugador abierto">{opened}</p></main>}createRoot(document.getElementById('fixture')).render(<Fixture/>);`;
 const result=await build({stdin:{contents:source,resolveDir:resolve('.'),sourcefile:'section-studio.tsx',loader:'tsx'},bundle:true,write:false,outfile:'section-studio.js',loader:{'.module.css':'local-css'},format:'iife',platform:'browser',jsx:'automatic',define:{'process.env.NODE_ENV':'"production"','process.env':'{}'},logLevel:'silent'});
 const moduleCss=result.outputFiles.filter(f=>f.path.endsWith('.css')).map(f=>f.text).join('\n'),js=result.outputFiles.find(f=>f.path.endsWith('.js')).text;
 const layout=await readFile('app/layout.tsx','utf8'),css=await Promise.all([...layout.matchAll(/import '\.\/(.+\.css)';/g)].map(([,file])=>readFile('app/'+file,'utf8')));
 return '<!doctype html><html lang="es" data-theme="dark"><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Revisión de equipos</title><style>'+css.join('\n').replace(/@import[^;]+;/g,'')+'\n'+moduleCss+'</style></head><body data-design="studio" data-generation="next"><div id="fixture"></div><script>'+js.replace(/<\/script/gi,'<\\/script')+'</script></body></html>';
}
