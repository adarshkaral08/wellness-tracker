export type DayLog = { date: string; meals: [boolean, boolean, boolean]; protein: boolean; gym: boolean; football: boolean; study: boolean; sleep: boolean }
export type Settings = { proteinTarget: number; calorieTarget: number; geminiKey?: string }
export type MealFood = { name: string; portion: string; calories: number; protein: number; carbs: number; fat: number }
export type MealEntry = { id: string; date: string; slot: 'Breakfast'|'Lunch'|'Dinner'|'Snack'; foods: MealFood[]; outside: boolean; createdAt: number }
export type ClassSlot = { id: string; weekday: number; start: string; end: string; course: string; location: string }
export type Evaluation = { id: string; course: string; type: string; date: string; time: string; weightage: number; syllabus: string; marks?: number }
export type StudyBlock = { id: string; date: string; course: string; title: string; minutes: number; done: boolean }
export type SleepEntry = { date: string; bed: string; wake: string; cheat: boolean }
export type Exercise = { id: string; day: string; name: string; sets: number; reps: string; weight: number }
export type GymEntry = { date: string; exercises: Exercise[] }
export type Backup = { version: 1|2; settings: Omit<Settings,'geminiKey'>; days: DayLog[]; meals?: MealEntry[]; schedule?: ClassSlot[]; evaluations?: Evaluation[]; blocks?: StudyBlock[]; sleeps?: SleepEntry[]; gym?: GymEntry[] }

const DB_NAME = 'daywell-local'
const DB_VERSION = 2
const stores = ['days','settings','meals','schedule','evaluations','blocks','sleeps','gym'] as const
function openDb(): Promise<IDBDatabase> { return new Promise((resolve,reject) => { const r=indexedDB.open(DB_NAME,DB_VERSION); r.onupgradeneeded=()=>{ const db=r.result; if(!db.objectStoreNames.contains('days'))db.createObjectStore('days',{keyPath:'date'}); if(!db.objectStoreNames.contains('settings'))db.createObjectStore('settings',{keyPath:'id'}); for(const s of stores.slice(2)) if(!db.objectStoreNames.contains(s)) db.createObjectStore(s,{keyPath:s==='schedule'?'id':s==='evaluations'?'id':s==='blocks'?'id':s==='meals'?'id':'date'}) }; r.onsuccess=()=>resolve(r.result); r.onerror=()=>reject(r.error) }) }
async function request<T>(store:string,mode:IDBTransactionMode,run:(s:IDBObjectStore)=>IDBRequest):Promise<T>{const db=await openDb();return new Promise((resolve,reject)=>{const tx=db.transaction(store,mode),req=run(tx.objectStore(store));req.onsuccess=()=>resolve(req.result as T);req.onerror=()=>reject(req.error);tx.oncomplete=()=>db.close();tx.onerror=()=>{db.close();reject(tx.error)}})}
const all=<T>(store:string)=>request<T[]>(store,'readonly',s=>s.getAll())
export const getDay=(date:string)=>request<DayLog|undefined>('days','readonly',s=>s.get(date))
export const putDay=(day:DayLog)=>request<IDBValidKey>('days','readwrite',s=>s.put(day))
export const getSettings=async():Promise<Settings>=>(await request<{id:string;value:Settings}|undefined>('settings','readonly',s=>s.get('main')))?.value??{proteinTarget:90,calorieTarget:2700}
export const putSettings=(value:Settings)=>request<IDBValidKey>('settings','readwrite',s=>s.put({id:'main',value}))
export const getAllDays=()=>all<DayLog>('days')
export const getMeals=()=>all<MealEntry>('meals'); export const putMeal=(v:MealEntry)=>request<IDBValidKey>('meals','readwrite',s=>s.put(v)); export const deleteMeal=(id:string)=>request<undefined>('meals','readwrite',s=>s.delete(id))
export const getSchedule=()=>all<ClassSlot>('schedule'); export const replaceSchedule=async(v:ClassSlot[])=>{const db=await openDb();await new Promise<void>((ok,no)=>{const tx=db.transaction('schedule','readwrite'),s=tx.objectStore('schedule');s.clear();v.forEach(x=>s.put(x));tx.oncomplete=()=>ok();tx.onerror=()=>no(tx.error)});db.close()}
export const getEvaluations=()=>all<Evaluation>('evaluations'); export const putEvaluation=(v:Evaluation)=>request<IDBValidKey>('evaluations','readwrite',s=>s.put(v)); export const deleteEvaluation=(id:string)=>request<undefined>('evaluations','readwrite',s=>s.delete(id))
export const getBlocks=()=>all<StudyBlock>('blocks'); export const putBlock=(v:StudyBlock)=>request<IDBValidKey>('blocks','readwrite',s=>s.put(v))
export const getSleeps=()=>all<SleepEntry>('sleeps'); export const putSleep=(v:SleepEntry)=>request<IDBValidKey>('sleeps','readwrite',s=>s.put(v))
export const getGyms=()=>all<GymEntry>('gym'); export const putGym=(v:GymEntry)=>request<IDBValidKey>('gym','readwrite',s=>s.put(v))
export async function exportBackup():Promise<Backup>{const [settings,days,meals,schedule,evaluations,blocks,sleeps,gym]=await Promise.all([getSettings(),getAllDays(),getMeals(),getSchedule(),getEvaluations(),getBlocks(),getSleeps(),getGyms()]);const {geminiKey:_,...safeSettings}=settings;return{version:2,settings:safeSettings,days,meals,schedule,evaluations,blocks,sleeps,gym}}
export async function importBackup(data:Backup){if(!data||![1,2].includes(data.version)||!Array.isArray(data.days)||!data.settings)throw new Error('Invalid Daywell backup'); await putSettings({...data.settings,geminiKey:(await getSettings()).geminiKey});for(const d of data.days)await putDay({...emptyDay(d.date),...d}); if(data.version===2){await replaceSchedule(data.schedule??[]);for(const [name,values] of [['meals',data.meals??[]],['evaluations',data.evaluations??[]],['blocks',data.blocks??[]],['sleeps',data.sleeps??[]],['gym',data.gym??[]]] as const){const db=await openDb();await new Promise<void>((ok,no)=>{const tx=db.transaction(name,'readwrite'),s=tx.objectStore(name);s.clear();values.forEach(x=>s.put(x));tx.oncomplete=()=>ok();tx.onerror=()=>no(tx.error)});db.close()}}}
export function localDate(date=new Date()){const y=date.getFullYear(),m=String(date.getMonth()+1).padStart(2,'0'),d=String(date.getDate()).padStart(2,'0');return`${y}-${m}-${d}`}
export function score(day:DayLog){const possible=120+(isGymDay(day.date)?25:0);const earned=day.meals.filter(Boolean).length*10+Number(day.protein)*20+Number(day.gym)*(isGymDay(day.date)?25:0)+Number(day.football)*15+Number(day.study)*25+Number(day.sleep)*30;return{earned,possible,percent:earned/possible}}
export function isGymDay(date:string){const w=new Date(`${date}T12:00:00`).getDay();return w===1||w===3||w===5}
export function streakFrom(days:DayLog[],today:string){const map=new Map(days.map(d=>[d.date,d]));let c=new Date(`${today}T12:00:00`);if(!(map.get(today)&&score(map.get(today)!).percent>=.7))c.setDate(c.getDate()-1);let n=0;while(true){const d=map.get(localDate(c));if(!d||score(d).percent<.7)break;n++;c.setDate(c.getDate()-1)}return n}
export const emptyDay=(date:string):DayLog=>({date,meals:[false,false,false],protein:false,gym:false,football:false,study:false,sleep:false})
