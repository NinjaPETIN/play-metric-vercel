export type NavigationPosition={windowY:number;mainY:number;at:number;anchor?:string;offset?:number};
export function readNavigationPosition(raw:string|null,now=Date.now()):NavigationPosition|null{
 try{const p=JSON.parse(raw??'null');if(!p||![p.windowY,p.mainY,p.at].every(Number.isFinite)||p.windowY<0||p.mainY<0||p.windowY>=1e7||p.mainY>=1e7||p.at>now+60000||now-p.at>=86400000)return null;return {windowY:p.windowY,mainY:p.mainY,at:p.at,...(typeof p.anchor==='string'&&/^[a-zA-Z0-9_:-]{1,100}$/.test(p.anchor)&&Number.isFinite(p.offset)&&Math.abs(p.offset)<10000?{anchor:p.anchor,offset:p.offset}:{})};}catch{return null;}
}
