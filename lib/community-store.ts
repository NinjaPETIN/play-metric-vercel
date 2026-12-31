import {NotebookStore} from './notebook-store';
import {publicReadingPick} from './social-reading-summary';
import {originalReadingTime,readingKey} from './reading-journal';
import {notebookAnalysis} from './notebook';
import {canonicalPlayContext} from './play-context';
import {createHash} from 'node:crypto';
import {z} from 'zod';
import {teamNames} from './team-overview';
import {profileSpecialties,type ProfileSpecialty,type ProfileSection} from './community-profile';
import type {InValue} from '@libsql/client';
import {database,databaseClient} from './database-env';
import {isAccountAdmin} from './account-plan';
import {canonicalAnalysisPath} from './workspace-state';
import type {CommunityResponse,SocialProfile,SocialEntry,SocialReport,SocialActivity,SocialRole} from './community-types';
export class CommunityError extends Error{constructor(public status:number,message:string){super(message);}}
let initialized:Promise<unknown>|undefined;
export async function communitySchema(){
 initialized??=databaseClient().executeMultiple(`
 CREATE TABLE IF NOT EXISTS social_readings(entry_id INTEGER PRIMARY KEY,author TEXT NOT NULL,selection_key TEXT NOT NULL,payload TEXT NOT NULL,UNIQUE(author,selection_key));
 CREATE INDEX IF NOT EXISTS social_readings_author ON social_readings(author);
 CREATE TABLE IF NOT EXISTS social_profiles(user_id TEXT PRIMARY KEY,handle TEXT NOT NULL COLLATE NOCASE UNIQUE,name TEXT NOT NULL,bio TEXT NOT NULL DEFAULT '',joined INTEGER NOT NULL,last_seen INTEGER NOT NULL DEFAULT 0,muted INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS social_entries(id INTEGER PRIMARY KEY AUTOINCREMENT,author TEXT NOT NULL,kind TEXT NOT NULL CHECK(kind IN ('post','comment','chat')),body TEXT NOT NULL,link TEXT,parent INTEGER,channel TEXT,created INTEGER NOT NULL,deleted INTEGER NOT NULL DEFAULT 0);
 CREATE INDEX IF NOT EXISTS social_entries_feed ON social_entries(kind,deleted,id);
 CREATE INDEX IF NOT EXISTS social_entries_author ON social_entries(author,kind,deleted,id);
 CREATE INDEX IF NOT EXISTS social_entries_parent ON social_entries(parent,deleted,id);
 CREATE INDEX IF NOT EXISTS social_entries_chat ON social_entries(channel,kind,deleted,id);
 CREATE TABLE IF NOT EXISTS social_edges(actor TEXT NOT NULL,target TEXT NOT NULL,kind TEXT NOT NULL CHECK(kind IN ('follow','block')),created INTEGER NOT NULL,PRIMARY KEY(actor,target,kind));
 CREATE INDEX IF NOT EXISTS social_edges_target ON social_edges(target,kind);
 CREATE TABLE IF NOT EXISTS social_reactions(actor TEXT NOT NULL,entry_id INTEGER NOT NULL,kind TEXT NOT NULL CHECK(kind IN ('like','save')),created INTEGER NOT NULL,PRIMARY KEY(actor,entry_id,kind));
 CREATE INDEX IF NOT EXISTS social_reactions_entry ON social_reactions(entry_id,kind);
 CREATE TABLE IF NOT EXISTS social_profile_details(user_id TEXT PRIMARY KEY,favorite_team TEXT,specialties TEXT NOT NULL DEFAULT '[]');
 CREATE TABLE IF NOT EXISTS social_channel_preferences(user_id TEXT NOT NULL,channel TEXT NOT NULL,muted INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(user_id,channel));
 CREATE TABLE IF NOT EXISTS social_pins(owner TEXT PRIMARY KEY,entry_id INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS social_media(owner TEXT NOT NULL,slot TEXT NOT NULL CHECK(slot IN ('avatar','banner')),revision TEXT NOT NULL,payload BLOB NOT NULL,PRIMARY KEY(owner,slot));
 CREATE INDEX IF NOT EXISTS social_media_revision ON social_media(revision);
 CREATE TABLE IF NOT EXISTS social_roles(user_id TEXT NOT NULL,role TEXT NOT NULL CHECK(role IN ('moderator','tipster')),granted_by TEXT NOT NULL,granted_at INTEGER NOT NULL,PRIMARY KEY(user_id,role));
 CREATE TABLE IF NOT EXISTS social_role_audit(id INTEGER PRIMARY KEY AUTOINCREMENT,actor TEXT NOT NULL,target TEXT NOT NULL,role TEXT NOT NULL,enabled INTEGER NOT NULL,created INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS social_reports(id INTEGER PRIMARY KEY AUTOINCREMENT,actor TEXT NOT NULL,entry_id INTEGER NOT NULL,reason TEXT NOT NULL,created INTEGER NOT NULL,state TEXT NOT NULL DEFAULT 'open',UNIQUE(actor,entry_id));
 `).catch(e=>{initialized=undefined;throw e;});await initialized;
}
const rows=async<T>(sql:string,args:InValue[]=[])=> (await database.prepare(sql).bind(...args).all<T>()).results;
const run=(sql:string,args:InValue[]=[])=>database.prepare(sql).bind(...args).run();
const text=(max:number,min=1)=>z.string().trim().min(min).max(max).refine(s=>!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069<>]/.test(s),'Texto no válido.');
const id=z.number().int().positive().max(Number.MAX_SAFE_INTEGER),target=z.string().min(1).max(128);
const handle=z.string().regex(/^[a-z][a-z0-9_]{2,23}$/).refine(v=>!['admin','statlane','soporte','moderador','support','staff'].includes(v),'Nombre de usuario reservado.');
export const socialActionSchema=z.discriminatedUnion('action',[
 z.object({action:z.literal('profile'),name:text(60,2),bio:text(180,0),handle,favoriteTeam:z.string().refine(v=>Object.hasOwn(teamNames,v)).nullable().optional(),specialties:z.array(z.enum(Object.keys(profileSpecialties) as [ProfileSpecialty,...ProfileSpecialty[]])).max(4).refine(v=>new Set(v).size===v.length).optional(),avatar:z.string().max(300000).nullable().optional(),banner:z.string().max(700000).nullable().optional()}).strict(),
 z.object({action:z.literal('post'),body:text(600),link:z.string().max(12000).optional(),notebookKey:readingKey.optional()}).strict(),
 z.object({action:z.literal('comment'),entryId:id,body:text(300)}).strict(),
 z.object({action:z.literal('chat'),channel:z.enum(['general','nba','ayuda']),body:text(400)}).strict(),
 z.object({action:z.literal('channel-preference'),channel:z.enum(['general','nba','ayuda']),muted:z.boolean()}).strict(),
 z.object({action:z.literal('pin'),entryId:id,enabled:z.boolean()}).strict(),
 z.object({action:z.literal('reaction'),entryId:id,kind:z.enum(['like','save']),enabled:z.boolean()}).strict(),
 z.object({action:z.literal('follow'),target,enabled:z.boolean()}).strict(),
 z.object({action:z.literal('block'),target,enabled:z.boolean()}).strict(),
 z.object({action:z.literal('report'),entryId:id,reason:text(240,4)}).strict(),
 z.object({action:z.literal('delete'),entryId:id}).strict(),
 z.object({action:z.literal('edit'),entryId:id,body:text(600)}).strict(),
 z.object({action:z.literal('resolve'),reportId:id}).strict(),
 z.object({action:z.literal('mute'),target,enabled:z.boolean()}).strict(),
 z.object({action:z.literal('role'),target,role:z.enum(['moderator','tipster']),enabled:z.boolean()}).strict()
]);
export function socialAnalysisLink(value:string|undefined){if(!value?.trim())return null;const path=canonicalPlayContext(value.trim())??canonicalAnalysisPath(value.trim());if(!path)throw new CommunityError(400,'Pegá un enlace relativo de una ficha de jugador con sus filtros, por ejemplo /jugadores/…?stat=points&season=2026&line=20.5.');return path;}
type ProfileRow={user_id:string;handle:string;name:string;bio:string;joined:number;muted:number};
export async function ensureSocialUser(userId:string,name:string){await communitySchema();const safeName=name.includes('@')?'Miembro NBA':name.trim().normalize('NFC').replace(/[<>\u0000-\u001f]/g,'').slice(0,60)||'Miembro NBA';const generated='u_'+createHash('sha256').update(userId).digest('hex').slice(0,16);await run('INSERT INTO social_profiles(user_id,handle,name,joined) VALUES (?,?,?,?) ON CONFLICT(user_id) DO NOTHING',[userId,generated,safeName,Date.now()]);}
const blockSql=(author:string)=>`NOT EXISTS(SELECT 1 FROM social_edges b WHERE b.kind='block' AND ((b.actor=? AND b.target=${author}) OR (b.target=? AND b.actor=${author})))`;
async function profile(viewer:string,userId:string):Promise<SocialProfile>{
 const r=await rows<ProfileRow&{posts:number;followers:number;following:number;followed:number;blocked:number;granted_roles:string;avatar:string|null;banner:string|null;favorite_team:string|null;specialties:string|null}>(`SELECT p.*,d.favorite_team,d.specialties,(SELECT group_concat(role) FROM social_roles WHERE user_id=p.user_id) granted_roles,(SELECT revision FROM social_media WHERE owner=p.user_id AND slot='avatar') avatar,(SELECT revision FROM social_media WHERE owner=p.user_id AND slot='banner') banner, (SELECT count(*) FROM social_entries WHERE author=p.user_id AND kind='post' AND deleted=0) posts,(SELECT count(*) FROM social_edges WHERE target=p.user_id AND kind='follow') followers,(SELECT count(*) FROM social_edges WHERE actor=p.user_id AND kind='follow') following,EXISTS(SELECT 1 FROM social_edges WHERE actor=? AND target=p.user_id AND kind='follow') followed,EXISTS(SELECT 1 FROM social_edges WHERE actor=? AND target=p.user_id AND kind='block') blocked FROM social_profiles p LEFT JOIN social_profile_details d ON d.user_id=p.user_id WHERE p.user_id=?`,[viewer,viewer,userId]);
 const p=r[0];if(!p)throw new CommunityError(404,'Perfil no encontrado.');return {id:p.user_id,handle:p.handle,name:p.name,bio:p.bio,favoriteTeam:p.favorite_team??null,specialties:p.specialties?JSON.parse(p.specialties) as ProfileSpecialty[]:[],badges:publicBadges(p.user_id,p.granted_roles),avatar:mediaPath(p.avatar),banner:mediaPath(p.banner),joined:p.joined,posts:p.posts,followers:p.followers,following:p.following,followed:!!p.followed,blocked:!!p.blocked};
}
type EntryRow={id:number;parent:number|null;kind:SocialEntry['kind'];body:string;link:string|null;created:number;author:string;handle:string;name:string;granted_roles:string;avatar:string|null;likes:number;comments:number;liked:number;saved:number};
async function entries(viewer:string,where:string,args:InValue[],before=0){
 const found=await rows<EntryRow>(`SELECT e.id,e.parent,e.kind,e.body,e.link,e.created,e.author,p.handle,p.name,(SELECT group_concat(role) FROM social_roles WHERE user_id=p.user_id) granted_roles,(SELECT revision FROM social_media WHERE owner=p.user_id AND slot='avatar') avatar,(SELECT count(*) FROM social_reactions WHERE entry_id=e.id AND kind='like') likes,(SELECT count(*) FROM social_entries WHERE parent=e.id AND kind='comment' AND deleted=0) comments,EXISTS(SELECT 1 FROM social_reactions WHERE actor=? AND entry_id=e.id AND kind='like') liked,EXISTS(SELECT 1 FROM social_reactions WHERE actor=? AND entry_id=e.id AND kind='save') saved FROM social_entries e JOIN social_profiles p ON p.user_id=e.author WHERE e.deleted=0 AND ${blockSql('e.author')} AND (${where}) ${before?'AND e.id<?':''} ORDER BY e.id DESC LIMIT 31`,[viewer,viewer,viewer,viewer,...args,...(before?[before]:[])]);
 const readingRows=found.length?await rows<{entry_id:number;payload:string}>('SELECT entry_id,payload FROM social_readings WHERE entry_id IN ('+found.map(()=>'?').join(',')+')',found.map(r=>r.id)):[];
 const attached=new Map(readingRows.flatMap(r=>{try{return [[r.entry_id,JSON.parse(r.payload) as import('./community-types').SocialReading] as const];}catch{return [];}}));
 const next=found.length>30?found[29].id:null;return {entries:found.slice(0,30).map(r=>({...(attached.has(r.id)?{reading:attached.get(r.id)}:{}),id:r.id,parentId:r.parent,kind:r.kind,body:r.body,link:r.link,created:r.created,author:{id:r.author,handle:r.handle,name:r.name,badges:publicBadges(r.author,r.granted_roles),avatar:mediaPath(r.avatar)},likes:r.likes,comments:r.comments,liked:!!r.liked,saved:!!r.saved})),next};
}
async function visibleEntry(viewer:string,entryId:number){const r=await rows<{id:number;author:string;kind:string}>(`SELECT e.id,e.author,e.kind FROM social_entries e WHERE e.id=? AND e.deleted=0 AND ${blockSql('e.author')}`,[entryId,viewer,viewer]);if(!r[0])throw new CommunityError(404,'La publicación ya no está disponible.');return r[0];}
async function allowedTarget(viewer:string,targetId:string){if(viewer===targetId)throw new CommunityError(400,'Elegí otro usuario.');const p=await rows(`SELECT user_id FROM social_profiles WHERE user_id=? AND ${blockSql('user_id')}`,[targetId,viewer,viewer]);if(!p.length)throw new CommunityError(404,'Perfil no disponible.');}
export async function readCommunity(viewer:string,options:{view:string;context?:string;handle?:string;channel?:string;entryId?:number;before?:number;search?:string;section?:ProfileSection;after?:number;kind?:'posts'|'analysis'|'people'}):Promise<CommunityResponse>{
 await communitySchema();const {view,handle:requested,entryId,before=0}=options;
 if(view==='play-thread'){const context=canonicalPlayContext(options.context);if(!context)throw new CommunityError(400,'Jugada no válida.');return entries(viewer,"e.kind='post' AND e.link=?",[context],before);}
 if(view==='search'){
  const term=(options.search??'').trim();if(term.length>60)throw new CommunityError(400,'La búsqueda es demasiado larga.');
  const pattern='%'+term.replace(/[\\%_]/g,character=>'\\'+character)+'%',kind=options.kind??'posts';if(!['posts','analysis','people'].includes(kind))throw new CommunityError(400,'Tipo de búsqueda no válido.');
  if(kind==='people'){const ids=await rows<{user_id:string}>(`SELECT p.user_id FROM social_profiles p WHERE (p.name LIKE ? ESCAPE '\\' OR p.handle LIKE ? ESCAPE '\\') AND ${blockSql('p.user_id')} ORDER BY p.joined DESC,p.user_id LIMIT 30`,[pattern,pattern,viewer,viewer]);return {people:await Promise.all(ids.map(p=>profile(viewer,p.user_id)))};}
  return entries(viewer,"e.kind='post' AND (e.body LIKE ? ESCAPE '\\' OR p.name LIKE ? ESCAPE '\\' OR p.handle LIKE ? ESCAPE '\\')"+(kind==='analysis'?' AND e.link IS NOT NULL':''),[pattern,pattern,pattern],before);
 }
 if(view==='chat-status'){
  const channel=options.channel??'general',after=options.after??0;
  if(!['general','nba','ayuda'].includes(channel)||!Number.isSafeInteger(after)||after<0)throw new CommunityError(400,'Consulta no válida.');
  const muted=!!(await rows("SELECT 1 FROM social_channel_preferences WHERE user_id=? AND channel=? AND muted=1",[viewer,channel])).length;
  const visible=`e.kind='chat' AND e.channel=? AND e.deleted=0 AND ${blockSql('e.author')}`;
  const latest=(await rows<{id:number}>(`SELECT e.id FROM social_entries e WHERE ${visible} ORDER BY e.id DESC LIMIT 1`,[channel,viewer,viewer]))[0]?.id??0;
  const unread=options.after===undefined||muted?0:(await rows<{n:number}>(`SELECT count(*) n FROM (SELECT e.id FROM social_entries e WHERE ${visible} AND e.id>? AND e.author<>? LIMIT 100)`,[channel,viewer,viewer,after,viewer]))[0]?.n??0;
  return {latest,unread,channelMuted:muted};
 }
 if(view==='post'){if(!entryId)throw new CommunityError(400,'Publicación no válida.');return entries(viewer,"e.kind='post' AND e.id=?",[entryId]);}
 if(view==='chat'){
  const channel=['general','nba','ayuda'].includes(options.channel??'')?options.channel!:'general';await run('UPDATE social_profiles SET last_seen=? WHERE user_id=? AND last_seen<?',[Date.now(),viewer,Date.now()-60000]);
  const result=await entries(viewer,"e.kind='chat' AND e.channel=?",[channel],before);const active=await rows<{n:number;muted:number}>(`SELECT count(*) n,(SELECT muted FROM social_profiles WHERE user_id=?) muted FROM social_profiles WHERE last_seen>? AND ${blockSql('user_id')}`,[viewer,Date.now()-120000,viewer,viewer]);return {...result,entries:result.entries.reverse(),active:active[0]?.n??0,mutedChannels:(await rows<{channel:'general'|'nba'|'ayuda'}>('SELECT channel FROM social_channel_preferences WHERE user_id=? AND muted=1',[viewer])).map(r=>r.channel),canPost:!active[0]?.muted,canModerate:(await communityPermissions(viewer)).canModerate};
 }
 if(view==='thread'){if(!entryId)throw new CommunityError(400,'Publicación no válida.');const p=await visibleEntry(viewer,entryId);if(p.kind!=='post')throw new CommunityError(400,'Elegí una publicación.');const result=await entries(viewer,"e.kind='comment' AND e.parent=?",[entryId],before);return {...result,entries:result.entries.reverse()};}
 if(view==='moderation'){
  if(!(await communityPermissions(viewer)).canModerate)throw new CommunityError(403,'Acceso exclusivo de moderación.');const reports=await rows<SocialReport>(`SELECT r.id,r.entry_id entryId,e.body,r.reason,e.author authorId,p.name authorName,r.state,r.created FROM social_reports r JOIN social_entries e ON e.id=r.entry_id JOIN social_profiles p ON p.user_id=e.author WHERE r.state='open' ORDER BY r.id DESC LIMIT 50`);return {reports};
 }
 if(view==='roles'){
  if(!isAccountAdmin(viewer))throw new CommunityError(403,'Solo el CEO puede administrar las insignias.');
  const search=(options.search??'').trim().slice(0,60),pattern='%'+search.replace(/[\\%_]/g,'\\$&')+'%';
  const ids=await rows<{user_id:string}>("SELECT user_id FROM social_profiles WHERE (handle LIKE ? ESCAPE '\\' OR name LIKE ? ESCAPE '\\') ORDER BY joined DESC,user_id LIMIT 30",[pattern,pattern]);
  return {people:await Promise.all(ids.map(r=>profile(viewer,r.user_id)))};
 }
 if(view==='blocked'){const ids=await rows<{target:string}>("SELECT target FROM social_edges WHERE actor=? AND kind='block' ORDER BY created DESC LIMIT 100",[viewer]);return {blocked:await Promise.all(ids.map(r=>profile(viewer,r.target)))};}
 if(view==='activity'){
  const activity=await rows<SocialActivity>(`SELECT a.id,a.handle,a.text,a.created,a.entryId FROM (
   SELECT 'f:'||x.actor||':'||x.created id,x.actor,p.handle,p.name||' empezó a seguirte' text,x.created,NULL entryId FROM social_edges x JOIN social_profiles p ON p.user_id=x.actor WHERE x.kind='follow' AND x.target=?
   UNION ALL SELECT 'l:'||x.actor||':'||x.entry_id id,x.actor,p.handle,p.name||' indicó que le gusta tu publicación' text,x.created,e.id entryId FROM social_reactions x JOIN social_entries e ON e.id=x.entry_id JOIN social_profiles p ON p.user_id=x.actor WHERE x.kind='like' AND e.author=? AND e.deleted=0
   UNION ALL SELECT 'c:'||c.id id,c.author actor,p.handle,p.name||' comentó tu publicación' text,c.created,e.id entryId FROM social_entries c JOIN social_entries e ON e.id=c.parent JOIN social_profiles p ON p.user_id=c.author WHERE c.kind='comment' AND c.deleted=0 AND e.deleted=0 AND e.author=?
  ) a WHERE a.actor<>? AND ${blockSql('a.actor')} ORDER BY a.created DESC LIMIT 40`,[viewer,viewer,viewer,viewer,viewer,viewer]);return {activity};
 }
 const permissions=await communityPermissions(viewer),admin=permissions.owner,canModerate=permissions.canModerate;
 const me=await profile(viewer,viewer),own=await rows<{muted:number}>('SELECT muted FROM social_profiles WHERE user_id=?',[viewer]);
 if(view==='profile'){
  const p=requested==='me'||!requested?me:(await rows<{user_id:string}>(`SELECT user_id FROM social_profiles WHERE handle=? AND ${blockSql('user_id')}`,[requested,viewer,viewer]))[0];
  const who='id' in (p??{})?(p as SocialProfile).id:(p as {user_id:string}|undefined)?.user_id;if(!who)throw new CommunityError(404,'Perfil no disponible.');const section=options.section??'posts';if(!['posts','analysis','activity'].includes(section))throw new CommunityError(400,'Sección no válida.');
  const condition=section==='activity'?`e.author=? AND (e.kind='chat' OR (e.kind='comment' AND EXISTS(SELECT 1 FROM social_entries parent WHERE parent.id=e.parent AND parent.kind='post' AND parent.deleted=0 AND ${blockSql('parent.author')})))`:"e.kind='post' AND e.author=?"+(section==='analysis'?' AND e.link IS NOT NULL':'');
  const pin=section==='activity'?null:(await entries(viewer,"e.kind='post' AND e.author=? AND e.id=(SELECT entry_id FROM social_pins WHERE owner=?)"+(section==='analysis'?' AND e.link IS NOT NULL':''),[who,who])).entries[0]??null;
  return {me:{...me,admin,canModerate,muted:!!own[0]?.muted},profile:await profile(viewer,who),pinned:pin,...await entries(viewer,condition,section==='activity'?[who,viewer,viewer]:[who],before)};
 }
 if(view==='people'||view==='followers'||view==='following'){
  let ids:{user_id:string}[];
  if(view==='people')ids=await rows<{user_id:string}>(`SELECT user_id FROM social_profiles WHERE user_id<>? AND ${blockSql('user_id')} ORDER BY joined DESC LIMIT 12`,[viewer,viewer,viewer]);
  else{const owner=requested?(await rows<{user_id:string}>(`SELECT user_id FROM social_profiles WHERE handle=? AND ${blockSql('user_id')}`,[requested,viewer,viewer]))[0]?.user_id:viewer;if(!owner)throw new CommunityError(404,'Perfil no disponible.');ids=await rows<{user_id:string}>(`SELECT p.user_id FROM social_profiles p JOIN social_edges x ON ${view==='followers'?'x.actor=p.user_id AND x.target=?':'x.target=p.user_id AND x.actor=?'} WHERE x.kind='follow' AND ${blockSql('p.user_id')} ORDER BY x.created DESC LIMIT 50`,[owner,viewer,viewer]);}
  return {people:await Promise.all(ids.map(r=>profile(viewer,r.user_id)))};
 }
 const condition=view==='saved'?"e.kind='post' AND EXISTS(SELECT 1 FROM social_reactions WHERE actor=? AND entry_id=e.id AND kind='save')":view==='following-feed'?"e.kind='post' AND EXISTS(SELECT 1 FROM social_edges WHERE actor=? AND target=e.author AND kind='follow')":"e.kind='post'";
 return {me:{...me,admin,canModerate,muted:!!own[0]?.muted},...await entries(viewer,condition,['saved','following-feed'].includes(view)?[viewer]:[],before)};
}
export async function writeCommunity(viewer:string,input:unknown){
 await communitySchema();const parsed=socialActionSchema.safeParse(input);if(!parsed.success)throw new CommunityError(400,parsed.error.issues[0]?.message??'Revisá los datos.');const a=parsed.data,now=Date.now();
 if(a.action==='role'){
  if(!isAccountAdmin(viewer))throw new CommunityError(403,'Solo el CEO puede administrar las insignias.');
  if(isAccountAdmin(a.target))throw new CommunityError(400,'La insignia CEO está vinculada a la cuenta propietaria.');
  if(!(await rows('SELECT user_id FROM social_profiles WHERE user_id=?',[a.target])).length)throw new CommunityError(404,'Perfil no encontrado.');
  await database.batch([
   a.enabled?database.prepare('INSERT INTO social_roles(user_id,role,granted_by,granted_at) VALUES (?,?,?,?) ON CONFLICT(user_id,role) DO NOTHING').bind(a.target,a.role,viewer,now):database.prepare('DELETE FROM social_roles WHERE user_id=? AND role=?').bind(a.target,a.role),
   database.prepare('INSERT INTO social_role_audit(actor,target,role,enabled,created) VALUES (?,?,?,?,?)').bind(viewer,a.target,a.role,a.enabled?1:0,now)
  ]);return;
 }
 if(['post','comment','chat','edit','profile','pin'].includes(a.action)){const p=await rows<{muted:number}>('SELECT muted FROM social_profiles WHERE user_id=?',[viewer]);if(p[0]?.muted)throw new CommunityError(403,'Tu cuenta no puede publicar por una decisión de moderación.');}
 if(a.action==='profile'){
  const existing=await rows('SELECT user_id FROM social_profiles WHERE handle=? AND user_id<>?',[a.handle,viewer]);if(existing.length)throw new CommunityError(409,'Ese nombre de usuario ya está en uso.');
  const changes=[database.prepare('UPDATE social_profiles SET name=?,bio=?,handle=? WHERE user_id=?').bind(a.name,a.bio,a.handle,viewer)];
  if(a.favoriteTeam!==undefined||a.specialties!==undefined){const previous=(await rows<{favorite_team:string|null;specialties:string}>('SELECT favorite_team,specialties FROM social_profile_details WHERE user_id=?',[viewer]))[0];changes.push(database.prepare('INSERT INTO social_profile_details(user_id,favorite_team,specialties) VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET favorite_team=excluded.favorite_team,specialties=excluded.specialties').bind(viewer,a.favoriteTeam===undefined?previous?.favorite_team??null:a.favoriteTeam,a.specialties===undefined?previous?.specialties??'[]':JSON.stringify(a.specialties)));}
  for(const slot of ['avatar','banner'] as const){
   if(a[slot]===undefined)continue;
   if(a[slot]===null){changes.push(database.prepare('DELETE FROM social_media WHERE owner=? AND slot=?').bind(viewer,slot));continue;}
   let image;try{image=await (await import('./community-image')).normalizeProfileImage(a[slot],slot);}catch(e){throw new CommunityError(400,e instanceof Error?e.message:'Imagen no válida.');}
   changes.push(database.prepare('INSERT INTO social_media(owner,slot,revision,payload) VALUES (?,?,?,?) ON CONFLICT(owner,slot) DO UPDATE SET revision=excluded.revision,payload=excluded.payload').bind(viewer,slot,image.revision,image.bytes));
  }
  try{await database.batch(changes);}catch{throw new CommunityError(409,'No pudimos guardar ese nombre de usuario. Probá con otro.');}return;
 }
 if(a.action==='post'&&a.notebookKey){
  const saved=(await new NotebookStore(databaseClient()).list(viewer)).find(r=>r.key===a.notebookKey);
  if(!saved||!originalReadingTime(saved.pick,saved.savedAt)||Date.parse(saved.pick.sourceAt)>Date.parse(saved.savedAt))throw new CommunityError(400,'Elegí una lectura propia guardada antes del inicio.');
  if((await rows('SELECT entry_id FROM social_readings WHERE author=? AND selection_key=?',[viewer,a.notebookKey])).length)return;
  const reading={pick:publicReadingPick(saved.pick),savedAt:saved.savedAt,publishedAt:now};
  try{await databaseClient().batch([
   {sql:"INSERT INTO social_entries(author,kind,body,link,parent,channel,created) VALUES (?,'post',?,?,NULL,NULL,?)",args:[viewer,a.body,notebookAnalysis(saved.pick),now]},
   {sql:'INSERT INTO social_readings(entry_id,author,selection_key,payload) VALUES (last_insert_rowid(),?,?,?)',args:[viewer,a.notebookKey,JSON.stringify(reading)]}
  ],'write');}catch(e){if(!(await rows('SELECT entry_id FROM social_readings WHERE author=? AND selection_key=?',[viewer,a.notebookKey])).length)throw e;}
  return;
 }
 if(a.action==='post'||a.action==='chat'||a.action==='comment'){
  if(a.action==='comment'){const p=await visibleEntry(viewer,a.entryId);if(p.kind!=='post')throw new CommunityError(400,'Elegí una publicación.');}
  await run('INSERT INTO social_entries(author,kind,body,link,parent,channel,created) VALUES (?,?,?,?,?,?,?)',[viewer,a.action==='post'?'post':a.action==='chat'?'chat':'comment',a.body,a.action==='post'?socialAnalysisLink(a.link):null,a.action==='comment'?a.entryId:null,a.action==='chat'?a.channel:null,now]);return;
 }
 if(a.action==='channel-preference'){await run('INSERT INTO social_channel_preferences(user_id,channel,muted) VALUES (?,?,?) ON CONFLICT(user_id,channel) DO UPDATE SET muted=excluded.muted',[viewer,a.channel,a.muted?1:0]);return;}
 if(a.action==='pin'){
  const p=await visibleEntry(viewer,a.entryId);if(p.author!==viewer||p.kind!=='post')throw new CommunityError(403,'Solo podés fijar tus propias publicaciones.');
  if(a.enabled)await run('INSERT INTO social_pins(owner,entry_id) VALUES (?,?) ON CONFLICT(owner) DO UPDATE SET entry_id=excluded.entry_id',[viewer,a.entryId]);else await run('DELETE FROM social_pins WHERE owner=? AND entry_id=?',[viewer,a.entryId]);return;
 }
 if(a.action==='reaction'){const p=await visibleEntry(viewer,a.entryId);if(p.kind!=='post')throw new CommunityError(400,'Elegí una publicación.');if(a.enabled)await run('INSERT INTO social_reactions(actor,entry_id,kind,created) VALUES (?,?,?,?) ON CONFLICT DO NOTHING',[viewer,a.entryId,a.kind,now]);else await run('DELETE FROM social_reactions WHERE actor=? AND entry_id=? AND kind=?',[viewer,a.entryId,a.kind]);return;}
 if(a.action==='follow'){await allowedTarget(viewer,a.target);if(a.enabled)await run("INSERT INTO social_edges(actor,target,kind,created) VALUES (?,?,'follow',?) ON CONFLICT DO NOTHING",[viewer,a.target,now]);else await run("DELETE FROM social_edges WHERE actor=? AND target=? AND kind='follow'",[viewer,a.target]);return;}
 if(a.action==='block'){
  if(viewer===a.target)throw new CommunityError(400,'No podés bloquearte.');if(a.enabled){if(!(await rows('SELECT user_id FROM social_profiles WHERE user_id=?',[a.target])).length)throw new CommunityError(404,'Perfil no encontrado.');await database.batch([database.prepare("INSERT INTO social_edges(actor,target,kind,created) VALUES (?,?,'block',?) ON CONFLICT DO NOTHING").bind(viewer,a.target,now),database.prepare("DELETE FROM social_edges WHERE kind='follow' AND ((actor=? AND target=?) OR (actor=? AND target=?))").bind(viewer,a.target,a.target,viewer)]);}else await run("DELETE FROM social_edges WHERE actor=? AND target=? AND kind='block'",[viewer,a.target]);return;
 }
 if(a.action==='report'){await visibleEntry(viewer,a.entryId);await run('INSERT INTO social_reports(actor,entry_id,reason,created) VALUES (?,?,?,?) ON CONFLICT(actor,entry_id) DO UPDATE SET reason=excluded.reason,state=\'open\'',[viewer,a.entryId,a.reason,now]);return;}
 if(a.action==='delete'||a.action==='edit'){
  const permissions=await communityPermissions(viewer),admin=permissions.canModerate;
  const p=admin&&a.action==='delete'?(await rows<{author:string;kind:string}>('SELECT author,kind FROM social_entries WHERE id=?',[a.entryId]))[0]:await visibleEntry(viewer,a.entryId);if(!p)throw new CommunityError(404,'Contenido no disponible.');if(p.author!==viewer&&isAccountAdmin(p.author)&&!permissions.owner)throw new CommunityError(403,'Solo el CEO puede moderar el contenido de esta cuenta.');if(p.author!==viewer&&!(admin&&a.action==='delete'))throw new CommunityError(403,'Solo podés modificar tu contenido.');if(a.action==='edit'&&p.kind!=='post')throw new CommunityError(400,'Solo se editan publicaciones.');
  if(a.action==='delete')await run('UPDATE social_entries SET deleted=1 WHERE id=? OR parent=?',[a.entryId,a.entryId]);else await run('UPDATE social_entries SET body=? WHERE id=? AND author=?',[a.body,a.entryId,viewer]);return;
 }
 const permissions=await communityPermissions(viewer);
 if(!permissions.canModerate)throw new CommunityError(403,'Acceso exclusivo de moderación.');
 if(a.action==='resolve')await run("UPDATE social_reports SET state='resolved' WHERE id=?",[a.reportId]);
 if(a.action==='mute'){if((await communityPermissions(a.target)).canModerate&&!permissions.owner)throw new CommunityError(403,'Solo el CEO puede restringir cuentas del equipo.');if(a.target===viewer)throw new CommunityError(400,'No podés suspender tu propia cuenta.');await run('UPDATE social_profiles SET muted=? WHERE user_id=?',[a.enabled?1:0,a.target]);}
}

const mediaPath=(revision:string|null)=>revision?'/api/community/media/'+revision:null;
export async function readSocialMedia(viewer:string,revision:string){
 await communitySchema();
 const found=await rows<{payload:ArrayBuffer}>(`SELECT m.payload FROM social_media m JOIN social_profiles p ON p.user_id=m.owner WHERE m.revision=? AND ${blockSql('m.owner')} LIMIT 1`,[revision,viewer,viewer]);
 return found[0]?Buffer.from(found[0].payload):null;
}

function publicBadges(userId:string,granted:string|null):SocialRole[]{const roles=(granted??'').split(',');return [...(isAccountAdmin(userId)?['ceo' as const]:[]),...(['moderator','tipster'] as const).filter(role=>roles.includes(role))];}
export async function communityPermissions(userId:string){await communitySchema();const owner=isAccountAdmin(userId);if(owner)return {owner:true,canModerate:true};const moderator=await rows("SELECT 1 FROM social_roles WHERE user_id=? AND role='moderator'",[userId]);return {owner:false,canModerate:!!moderator.length};}
