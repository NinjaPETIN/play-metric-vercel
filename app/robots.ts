import type {MetadataRoute} from 'next';import {siteOrigin} from '../lib/site-metadata';
export default function robots():MetadataRoute.Robots{return {rules:{userAgent:'*',allow:'/',disallow:['/api/','/cuenta','/admin/','/afiliados','/elite','/perfil','/beta/','/login','/auth/','/logout','/r/']},sitemap:siteOrigin()+'/sitemap.xml'};}
