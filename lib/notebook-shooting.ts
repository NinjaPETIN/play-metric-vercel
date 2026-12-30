export type NotebookShotCounts={fieldGoalsAttempted?:number;threeAttempts?:number};
export function notebookAttempt(value:unknown):number|null{
 return typeof value==='number'&&Number.isFinite(value)&&Number.isInteger(value)&&value>=0?value:null;
}
export function notebookShooting(sample:NotebookShotCounts[]){
 const summarize=(key:keyof NotebookShotCounts)=>{
  const values=sample.map(game=>notebookAttempt(game[key])).filter((n):n is number=>n!==null);
  return {average:values.length?values.reduce((sum,n)=>sum+n,0)/values.length:null,n:values.length,total:sample.length};
 };
 return {fieldGoals:summarize('fieldGoalsAttempted'),threes:summarize('threeAttempts')};
}
