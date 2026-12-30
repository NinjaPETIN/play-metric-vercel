import {z} from 'zod';
const baseId=z.string().regex(/^\d{10}:\d{1,10}:(points|rebounds|assists|threes)$/);
export const notebookAction=z.discriminatedUnion('action',[
 z.object({action:z.literal('save'),id:baseId,line:z.number().min(.5).max(200).refine(n=>Number.isInteger(n*2)).optional(),side:z.enum(['over','under']).optional()}).strict(),
 z.object({action:z.literal('pin'),id:z.string().regex(/^\d{10}:\d{1,10}:(points|rebounds|assists|threes)(:(over|under):\d{1,3}\.\d)?$/),pinned:z.boolean()}).strict(),
 z.object({action:z.literal('remove'),id:z.string().regex(/^\d{10}:\d{1,10}:(points|rebounds|assists|threes)(:(over|under):\d{1,3}\.\d)?$/)}).strict(),
]);
