'use client';
import {useEffect} from 'react';
export default function ReferralCapture(){useEffect(()=>{const controller=new AbortController();void fetch('/api/account/affiliates',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'claim'}),signal:controller.signal}).catch(()=>{});return()=>controller.abort();},[]);return null;}
