import {ImageResponse} from 'next/og';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {siteOrigin} from '../lib/site-metadata';
export const alt='Statlane: estadísticas NBA, contexto y comunidad';
export const size={width:1200,height:630};
export const contentType='image/png';
export default async function Image(){const font=await readFile(join(process.cwd(),'public/fonts/poppins-800.woff'));return new ImageResponse(<div style={{width:'100%',height:'100%',display:'flex',flexDirection:'column',padding:'56px 64px',background:'#0b1713',color:'#f2f5ee',fontFamily:'Poppins'}}><div style={{display:'flex',alignItems:'center',gap:18,fontSize:35,fontWeight:800}}><svg width="38" height="44" viewBox="0 0 38 44"><path d="M35 1L3 14V24L25 16V20L3 30V42L35 28V18L13 26V22L35 12Z" fill="#c4e898"/></svg>STATLANE</div><div style={{display:'flex',marginTop:56,fontSize:70,lineHeight:1.17,fontWeight:800,letterSpacing:-3}}>La NBA,</div><div style={{display:'flex',fontSize:70,lineHeight:1.17,fontWeight:800,letterSpacing:-3,color:'#c4e898'}}>con otra mirada.</div><div style={{display:'flex',marginTop:28,fontSize:24,color:'#b7c8bc'}}>Estadísticas · Contexto · Comunidad</div><div style={{display:'flex',justifyContent:'space-between',marginTop:'auto',borderTop:'1px solid #3b5345',paddingTop:20,fontSize:18,color:'#b7c8bc'}}><span>Tu análisis empieza con datos.</span><span>{new URL(siteOrigin()).host}</span></div></div>,{...size,fonts:[{name:'Poppins',data:font,weight:800,style:'normal'}]});}
