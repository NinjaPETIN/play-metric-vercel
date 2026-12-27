'use client';

import {useEffect,useRef,useState} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {ArrowRight} from 'lucide-react';
import {landingSlides,landingRotationMs,type LandingSlide} from './landing-slides';
import styles from './public-landing.module.css';

const number=(value:number)=>value.toLocaleString('es-AR');

function ResultsPreview({slide,active}:{slide:LandingSlide;active:boolean}){
 const hits=slide.results.filter(value=>value>slide.line).length;
 const scale=Math.ceil(Math.max(...slide.results,slide.line)/10)*10+10;
 return <figure className={styles.preview} aria-labelledby={'landing-preview-'+slide.id} aria-hidden={!active} inert={!active} data-hero-preview={slide.id} data-active={active}>
  <figcaption><div><small>EXPLORÁ UNA LÍNEA</small><strong id={'landing-preview-'+slide.id}>{slide.name}</strong><span>Puntos · Más de {number(slide.line)}</span></div><div className={styles.hit}><b>{Math.round(hits/slide.results.length*100)}%</b><small>{hits} de {slide.results.length} partidos</small></div></figcaption>
  <div className={styles.chartHeading}><span>Últimos {slide.results.length} partidos</span><small>Ejemplo ilustrativo</small></div>
  <div className={styles.chart} role="group" aria-label={`Ejemplo ilustrativo de ${slide.name}: ${slide.results.length} resultados comparados con más de ${number(slide.line)} puntos`}>
   <div className={styles.threshold} style={{top:(100-slide.line/scale*100)+'%'}}><span>{number(slide.line)}</span></div>
   {slide.results.map((value,i)=><div className={styles.barSlot} key={i}><span className={styles.bar} data-hit={value>slide.line} style={{height:(value/scale*100)+'%'}} tabIndex={active?0:-1} aria-label={`Partido de ejemplo ${i+1}: ${value} puntos, ${value>slide.line?'superó':'no superó'} ${number(slide.line)}`}><b>{value}</b><span className={styles.barTip}>Partido {i+1} · {value} puntos<br/>{value>slide.line?'Superó':'No superó'} {number(slide.line)}</span></span></div>)}
  </div>
  <div className={styles.chartFoot}><span>Más antiguos → Más recientes</span><Link href="/?view=markets" tabIndex={active?undefined:-1}>Analizar jugadores <ArrowRight size={14}/></Link></div>
 </figure>;
}

export default function LandingHero(){
 const [index,setIndex]=useState(0),[failed,setFailed]=useState<number[]>([]);
 const root=useRef<HTMLElement>(null),ready=useRef(new Set<number>());
 useEffect(()=>{
  const element=root.current;
  let timer:ReturnType<typeof setTimeout>|undefined,inView=true,disposed=false;
  const stopped=()=>{
   const focused=document.activeElement;
   return disposed||document.visibilityState!=='visible'||!inView||
    !!(focused instanceof Element&&element?.contains(focused)&&focused.matches(':focus-visible'));
  };
  const schedule=()=>{
   clearTimeout(timer);
   if(stopped())return;
   timer=setTimeout(()=>{
    if(stopped()){schedule();return;}
    setIndex(current=>{
     for(let offset=1;offset<landingSlides.length;offset++){
      const candidate=(current+offset)%landingSlides.length;
      if(ready.current.has(candidate))return candidate;
     }
     return current;
    });
    schedule();
   },landingRotationMs);
  };
  const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{inView=entries.some(e=>e.isIntersecting);schedule();},{threshold:.1});
  if(element)observer?.observe(element);
  // Actual interaction restarts the eight-second delay. Idle hover and touch focus
  // must not stop the cover forever; genuine keyboard focus remains undisturbed.
  const events=['focusin','focusout','pointerdown','pointerup','keydown','keyup'] as const;
  events.forEach(event=>element?.addEventListener(event,schedule));
  document.addEventListener('visibilitychange',schedule);schedule();
  return()=>{disposed=true;clearTimeout(timer);observer?.disconnect();events.forEach(event=>element?.removeEventListener(event,schedule));document.removeEventListener('visibilitychange',schedule);};
 },[]);
 const slide=landingSlides[index];
 return <section ref={root} className={styles.hero} aria-labelledby="arena-title" aria-live="off" id="plataforma" data-craft-depth data-landing-rotation data-slide={slide.id}>
  <div className={styles.heroCopy} data-craft-reveal="lead"><span className={styles.productBadge}><i aria-hidden="true"/>Tu espacio de análisis NBA</span><span className={styles.kicker}>NBA · ESTADÍSTICAS EN CONTEXTO</span>
   <h1 id="arena-title" className={styles.rotatingHeading} aria-label={slide.heading.join(' ')}>{landingSlides.map((item,i)=><span key={item.id} className={styles.headlineFrame} data-active={i===index} data-long={i>=2} aria-hidden="true"><span>{item.heading[0]}</span><em>{item.heading[1]}</em></span>)}</h1>
   <p>Estadísticas, contexto y comunidad para entender la NBA.</p>
   <div className={styles.actions}><Link className={styles.primary} href="/login/registro?return_to=%2Finicio">Crear cuenta gratis <ArrowRight size={17}/></Link><Link className={styles.secondary} href="/explorar">Explorar estadísticas</Link></div>
  </div>
  <div className={styles.heroArt} data-craft-reveal="data" data-seasonal-frost data-landing-hero-art>
   <div className={styles.heroPortraits} data-hero-portraits>{landingSlides.map((item,i)=><Image key={item.id} className={styles.heroPlayer} src={`https://cdn.nba.com/headshots/nba/latest/1040x760/${item.playerId}.png`} width={1040} height={760} sizes="(max-width:760px) 110vw, (max-width:1100px) 70vw, 46vw" loading="eager" fetchPriority={i===0?'high':'low'} alt={i===index?item.name:''} aria-hidden={i!==index} data-active={i===index} data-player={item.id} data-failed={failed.includes(i)} onLoad={()=>{ready.current.add(i);setFailed(old=>old.includes(i)?old.filter(value=>value!==i):old);}} onError={()=>{ready.current.delete(i);setFailed(old=>old.includes(i)?old:[...old,i]);}}/>)}</div>
   <div className={styles.previewStage}>{landingSlides.map((item,i)=><ResultsPreview key={item.id} slide={item} active={i===index}/>)}</div>
  </div>
 </section>;
}
