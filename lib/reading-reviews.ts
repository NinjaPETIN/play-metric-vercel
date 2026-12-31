import {ReadingJournalStore} from './reading-journal-store';
import {reviewReading,observationSignature} from './reading-journal';
import {readingObservation} from './reading-observation';
import {databaseClient} from './database-env';
import type {NotebookSaved} from './notebook';
import type {notebookInputs} from './notebook-feed';
import type {loadDashboard} from './provider';
export async function attachReadingReviews(user:string,rows:NotebookSaved[],input:Awaited<ReturnType<typeof notebookInputs>>,seasons:{season:number;data:Awaited<ReturnType<typeof loadDashboard>>|null}[]){
 const store=new ReadingJournalStore(databaseClient()),output:NotebookSaved[]=[],latest=await store.latestMany(user,rows.map(r=>r.key!));
 for(let i=0;i<rows.length;i+=4)output.push(...await Promise.all(rows.slice(i,i+4).map(async row=>{try{const source=seasons.find(s=>s.season===row.pick.season)?.data??null,event=readingObservation(row.pick,source,input.calendar,input.injuries,input.quality.status==='ready'),previous=latest.get(row.key!),rules=previous?.event&&observationSignature(previous.event)===observationSignature(event)?previous.rules:(await store.observe(user,row.key!,event)).rules;return {...row,readingReview:reviewReading(row.pick,rules,event)};}catch{return {...row,readingReview:{state:'unknown' as const,reasons:['No se pudo actualizar el replay.']}};}})));
 return output;
}
