'use client';
import NextImage from 'next/image';
import {useState} from 'react';
const Image=(NextImage as unknown as {default?:typeof NextImage}).default??NextImage;
export default function CatalogTablePortrait({id,name,card=false,'data-player-portrait':portrait}:{id:string;name:string;card?:boolean;'data-player-portrait'?:string}){
 const [loaded,setLoaded]=useState(false),[failed,setFailed]=useState(false);
 return <span data-player-portrait={portrait} className={card?'catalog-photo':'catalog-table-photo'} data-image-state={failed?'failed':loaded?'loaded':'loading'} aria-hidden="true">{(!loaded||failed)&&<span>{name.split(' ').map(word=>word[0]).slice(0,2).join('')}</span>}{!failed&&<Image src={'/api/nba/headshot/'+id+(card?'?size=large':'')} alt="" width={card?1040:60} height={card?760:76} sizes={card?'(max-width: 620px) 144px, 189px':'72px'} loading="lazy" unoptimized style={{opacity:loaded?1:0}} onLoad={()=>setLoaded(true)} onError={()=>setFailed(true)}/>}</span>;
}
