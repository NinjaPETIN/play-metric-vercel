'use client';
import {useSyncExternalStore} from 'react';
import {metricsAllowed,privacySubscribe,savePrivacy} from '../lib/privacy-preferences';
const server=()=>false;
export default function BetaMetrics(){const enabled=useSyncExternalStore(privacySubscribe,metricsAllowed,server);return <label className="beta-consent"><input type="checkbox" checked={enabled} onChange={e=>savePrivacy(e.target.checked)}/><span>Métricas de uso opcionales <a href="/privacidad">Privacidad</a></span></label>;}
