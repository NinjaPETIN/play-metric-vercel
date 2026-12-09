'use client';
import NextImage from 'next/image';
import {useState} from 'react';
const Image=(NextImage as unknown as {default?:typeof NextImage}).default??NextImage;
export default function CatalogTablePortrait({id,name}:{id:string;name:string}){
 const [loaded,setLoaded]=useState(false),[failed,setFailed]=useState(false);
 return <span className="catalog-table-photo" aria-hidden="true">{(!loaded||failed)&&<span>{name.split(' ').map(word=>word[0]).slice(0,2).join('')}</span>}{!failed&&<Image src={'/api/nba/headshot/'+id} alt="" width={60} height={76} sizes="72px" loading="lazy" unoptimized style={{opacity:loaded?1:0}} onLoad={()=>setLoaded(true)} onError={()=>setFailed(true)}/>}</span>;
}
