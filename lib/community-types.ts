import type {ProfileSpecialty} from './community-profile';
export type SocialRole='ceo'|'moderator'|'tipster';
export type SocialProfile={id:string;handle:string;name:string;bio:string;favoriteTeam?:string|null;specialties?:ProfileSpecialty[];badges:SocialRole[];avatar:string|null;banner:string|null;joined:number;posts:number;followers:number;following:number;followed:boolean;blocked:boolean};
export type SocialEntry={id:number;kind:'post'|'comment'|'chat';parentId?:number|null;body:string;link:string|null;created:number;author:{id:string;handle:string;name:string;avatar?:string|null;badges?:SocialRole[]};likes:number;comments:number;liked:boolean;saved:boolean};
export type SocialReport={id:number;entryId:number;body:string;reason:string;authorId:string;authorName:string;state:string;created:number};
export type SocialActivity={id:string;handle:string;text:string;created:number;entryId:number|null};
export type CommunityResponse={me?:SocialProfile&{admin:boolean;canModerate:boolean;muted:boolean};profile?:SocialProfile;people?:SocialProfile[];entries?:SocialEntry[];pinned?:SocialEntry|null;unread?:number;latest?:number;reports?:SocialReport[];blocked?:SocialProfile[];activity?:SocialActivity[];active?:number;mutedChannels?:Array<keyof typeof socialChannels>;channelMuted?:boolean;canPost?:boolean;canModerate?:boolean;next?:number|null};
export const socialChannels={general:'La conversación de toda la comunidad.',nba:'Partidos, jugadores y contexto.',ayuda:'Preguntas y ayuda entre miembros.'} as const;
