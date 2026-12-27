/** A slow font must not prevent exporting an otherwise complete card. */
export function waitForCardFonts(fonts:Promise<unknown>,timeout=1500):Promise<void>{
 return new Promise(resolve=>{
  const finish=()=>{clearTimeout(timer);resolve();};
  const timer=setTimeout(finish,timeout);
  void fonts.then(finish,finish);
 });
}
