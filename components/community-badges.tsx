'use client';
import {BadgeCheck,Crown,ShieldCheck} from 'lucide-react';
import type {SocialRole} from '../lib/community-types';
import styles from './community.module.css';
export const socialBadgeDetails={
 ceo:{label:'CEO',title:'CEO de Statlane',description:'Cuenta oficial de la persona responsable de Statlane. Puede administrar el equipo, las verificaciones y la comunidad.'},
 moderator:{label:'Moderador',title:'Moderador de la comunidad',description:'Miembro del equipo autorizado para revisar reportes, ocultar contenido y restringir publicaciones. Las insignias y los permisos del equipo los administra el CEO.'},
 tipster:{label:'Tipster verificado',title:'Tipster verificado por Statlane',description:'El equipo de Statlane revisó y aprobó este perfil como creador de análisis. La insignia acredita esa revisión del perfil; no certifica su rentabilidad ni garantiza resultados.'}
} as const;
export default function CommunityBadges({badges,onSelect}:{badges?:SocialRole[];onSelect:(role:SocialRole)=>void}){
 if(!badges?.length)return null;
 return <span className={styles.badges}>{badges.map(role=>{const Icon=role==='ceo'?Crown:role==='moderator'?ShieldCheck:BadgeCheck,info=socialBadgeDetails[role];return <button key={role} type="button" className={styles.badge+' '+styles[role]} title={info.title+' · Ver significado'} aria-label={info.title+' · Ver significado'} onClick={()=>onSelect(role)}><Icon size={14}/><span>{info.label}</span></button>;})}</span>;
}
