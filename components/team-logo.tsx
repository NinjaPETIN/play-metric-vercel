'use client';
import NextImage from 'next/image';
import {memo,useState} from 'react';

import {teamLogoUrl} from '../lib/team-logo-url';
// Next's CommonJS image entry can expose one extra default in native ESM renderers.
const Image=(NextImage as unknown as {default?:typeof NextImage}).default??NextImage;

/** Official NBA marks, with a readable fallback if the CDN is unavailable. */
function TeamLogo({team,size=24}:{team:string;size?:number}){
 const code=team.toUpperCase();
 const [failedSource,setFailedSource]=useState('');
 const src=teamLogoUrl(code)?'/api/nba/team-logo/'+code:'';
 return <span className="team-logo" style={{width:size,height:size}} aria-hidden="true">
 {src&&failedSource!==src?<Image unoptimized src={src} alt="" width={size} height={size} loading="lazy" decoding="async" onError={()=>setFailedSource(src)}/>:<svg className="team-logo-fallback" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18M5.6 5.6c8.5 2 4.3 10.8 12.8 12.8M5.6 18.4c2-8.5 10.8-4.3 12.8-12.8"/></svg>}
 </span>;
}

export default memo(TeamLogo);
