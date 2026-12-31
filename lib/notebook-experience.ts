import type {NotebookSaved} from './notebook';
export function notebookPerformance(rows:NotebookSaved[]){
 const resolved=rows.filter(r=>r.verification==='ready'&&['won','lost','push'].includes(r.result.status)&&r.result.value!==null&&Number.isFinite(r.result.value)&&Number.isFinite(r.pick.projection));
 const errors=resolved.map(r=>r.result.value!-r.pick.projection);
 return {n:resolved.length,mae:errors.length?errors.reduce((a,b)=>a+Math.abs(b),0)/errors.length:null,bias:errors.length?errors.reduce((a,b)=>a+b,0)/errors.length:null};
}
