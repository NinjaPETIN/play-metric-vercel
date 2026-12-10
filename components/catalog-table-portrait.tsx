'use client';
import NextImage from 'next/image';
import {useState} from 'react';
const Image=(NextImage as unknown as {default?:typeof NextImage}).default??NextImage;
export default function CatalogTablePortrait({id,name,card=false,featured=false,'data-player-portrait':portrait}:{id:string;name:string;card?:boolean;featured?:boolean;'data-player-portrait'?:string}){
 const [loaded,setLoaded]=useState(false),[failed,setFailed]=useState(false);
 const large=card||featured;
 return <span data-player-portrait={portrait} className={featured?'team-featured-photo':card?'catalog-photo':'catalog-table-photo'} data-image-state={failed?'failed':loaded?'loaded':'loading'} aria-hidden="true">{(!loaded||failed)&&<span>{name.split(' ').map(word=>word[0]).slice(0,2).join('')}</span>}{!failed&&<Image src={'/api/nba/headshot/'+id+(large?'?size=large':'')} alt="" width={large?1040:60} height={large?760:76} sizes={large?'(max-width: 620px) 144px, 189px':'72px'} loading="lazy" unoptimized style={{opacity:loaded?1:0}} onLoad={()=>setLoaded(true)} onError={()=>setFailed(true)}/>}</span>;
}
