'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {useState} from 'react';
import {MessagesSquare} from 'lucide-react';
import {useContinuityScope} from './local-continuity';
const Chat=dynamic(()=>import('./community-chat'),{loading:()=> <p className="conversation-loading" role="status">Abriendo la conversación…</p>});
export default function MatchConversation(){const scope=useContinuityScope(),[open,setOpen]=useState(true);return <details className="jornada-community" open={open} onToggle={e=>setOpen(e.currentTarget.open)}><summary><MessagesSquare size={21}/><span><strong>La tribuna</strong><small>Canal NBA · Comunidad</small></span></summary>{open&&(scope==='guest'?<div className="conversation-signin"><MessagesSquare size={34}/><h3>El juego también se conversa.</h3><p>Ingresá para compartir tu lectura y hablar con la comunidad.</p><Link className="button" href="/login?return_to=%2Fcomunidad%3Ftab%3Dchat%26canal%3Dnba">Ingresar al chat</Link><Link href="/comunidad">Conocer la comunidad</Link></div>:<div className="jornada-chat-body"><Chat key={scope} myId={scope} compact initialChannel="nba"/></div>)}</details>;}
