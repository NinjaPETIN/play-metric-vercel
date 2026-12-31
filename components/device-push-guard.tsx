'use client';
import {useEffect} from 'react';
import {useContinuityScope} from './local-continuity';
import {pushDeviceBinding} from '../lib/push-device';
export default function DevicePushGuard(){const scope=useContinuityScope();useEffect(()=>{let active=true;async function check(){try{const binding=await pushDeviceBinding();if(!active||!binding||binding.scope===scope)return;await pushDeviceBinding(null);if(!active)return;const registration=await navigator.serviceWorker?.getRegistration('/');for(const notification of await registration?.getNotifications()??[])notification.close();await (await registration?.pushManager?.getSubscription())?.unsubscribe();}catch{}}void check();const visible=()=>{if(!document.hidden)void check();};document.addEventListener('visibilitychange',visible);return()=>{active=false;document.removeEventListener('visibilitychange',visible);};},[scope]);return null;}
