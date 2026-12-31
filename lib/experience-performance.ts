import {z} from 'zod';
export const performanceReading=z.object({sample:z.string().uuid(),name:z.enum(['LCP','CLS','INP']),device:z.enum(['mobile','tablet','desktop']),value:z.number().finite().nonnegative(),consent:z.literal(true)}).strict().refine(r=>r.value<=(r.name==='CLS'?10:120000));
export type PerformanceReading=z.infer<typeof performanceReading>;
export function performanceRating(name:PerformanceReading['name'],value:number){const [good,poor]=name==='CLS'?[.1,.25]:name==='LCP'?[2500,4000]:[200,500];return value<=good?'good':value<=poor?'improve':'poor';}
export type PerformanceAggregate={name:PerformanceReading['name'];device:PerformanceReading['device'];count:number;total:number;good:number;improve:number;poor:number};
