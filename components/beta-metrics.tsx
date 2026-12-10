'use client';
import {useEffect,useSyncExternalStore} from 'react';
import {trackBeta} from '../lib/beta-events';
const consentEvent='pm:metrics:changed';
function subscribe(notify:()=>void){window.addEventListener(consentEvent,notify);window.addEventListener('storage',notify);return()=>{window.removeEventListener(consentEvent,notify);window.removeEventListener('storage',notify);};}
function consent(){try{return localStorage.getItem('pm:metrics:consent')==='yes-v2';}catch{return false;}}
const serverConsent=()=>false;
export default function BetaMetrics(){const enabled=useSyncExternalStore(subscribe,consent,serverConsent);useEffect(()=>{try{trackBeta('visit');}catch{}const click=(e:MouseEvent)=>{const a=(e.target as Element)?.closest?.('a[href]');if(a&&new URL((a as HTMLAnchorElement).href,window.location.origin).pathname==='/login')trackBeta('signup_click');};document.addEventListener('click',click);return()=>document.removeEventListener('click',click);},[]);return <label className="beta-consent"><input type="checkbox" checked={enabled} onChange={e=>{const on=e.target.checked;try{localStorage.setItem('pm:metrics:consent',on?'yes-v2':'no');window.dispatchEvent(new Event(consentEvent));if(on)trackBeta('visit');else localStorage.removeItem('pm:metrics:visitor');}catch{}}}/><span>Métricas de uso opcionales <a href="/privacidad">Privacidad</a></span></label>;}
