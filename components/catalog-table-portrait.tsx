'use client';
import NextImage from 'next/image';
import {useState,type CSSProperties} from 'react';
import styles from './catalog-table-portrait.module.css';

const Image=(NextImage as unknown as {default?:typeof NextImage}).default??NextImage;
type PortraitProps={id:string;name:string;card?:boolean;featured?:boolean;'data-player-portrait'?:string};
const compactFrame:CSSProperties={display:'block',position:'relative',overflow:'hidden',flex:'0 0 auto',borderRadius:7,background:'var(--soft)'};
const compactImage:CSSProperties={display:'block',width:'100%',height:'100%',objectFit:'cover',objectPosition:'center 20%'};
const compactInitials:CSSProperties={position:'absolute',inset:0,display:'grid',placeItems:'center',fontSize:12,color:'var(--muted)'};

export default function CatalogTablePortrait(props:PortraitProps){
 // Changing players also clears an earlier image failure, without an effect or stale frame.
 return <PortraitImage key={props.id+':'+!!props.card+':'+!!props.featured} {...props}/>;
}

function PortraitImage({id,name,card=false,featured=false,'data-player-portrait':portrait}:PortraitProps){
 const [loaded,setLoaded]=useState(false),[failed,setFailed]=useState(false),large=card||featured;
 return <span data-player-portrait={portrait} className={featured?'team-featured-photo':card?'catalog-photo':'catalog-table-photo '+styles.compact} data-image-state={failed?'failed':loaded?'loaded':'loading'} aria-hidden="true" style={large?{display:'block',position:'relative',overflow:'hidden'}:compactFrame}>
  {(!loaded||failed)&&<span style={large?undefined:compactInitials}>{name.split(' ').map(word=>word[0]).slice(0,2).join('')}</span>}
  {!failed&&<Image src={'/api/nba/headshot/'+id+(large?'?size=large':'')} alt="" width={large?1040:60} height={large?760:76} sizes={large?'(max-width: 620px) 144px, 189px':'40px'} loading="lazy" unoptimized style={{...(!large?compactImage:{}),opacity:loaded?1:0}} onLoad={()=>setLoaded(true)} onError={()=>setFailed(true)}/>}
 </span>;
}
