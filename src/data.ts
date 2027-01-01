export type DayLog = {
  date: string
  meals: [boolean, boolean, boolean]
  protein: boolean
  gym: boolean
  football: boolean
  study: boolean
  sleep: boolean
}

export type Settings = { proteinTarget: number; calorieTarget: number }
export type Backup = { version: 1; settings: Settings; days: DayLog[] }

const DB_NAME = 'daywell-local'
const DB_VERSION = 1

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains('days')) db.createObjectStore('days', { keyPath: 'date' })
      if (!db.objectStoreNames.contains('settings')) db.createObjectStore('settings', { keyPath: 'id' })
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function request<T>(store: string, mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode)
    const req = run(tx.objectStore(store))
    req.onsuccess = () => resolve(req.result as T)
    req.onerror = () => reject(req.error)
    tx.oncomplete = () => db.close()
    tx.onerror = () => { db.close(); reject(tx.error) }
  })
}

export const getDay = (date: string) => request<DayLog | undefined>('days', 'readonly', s => s.get(date))
export const putDay = (day: DayLog) => request<IDBValidKey>('days', 'readwrite', s => s.put(day))
export const getSettings = async (): Promise<Settings> => (await request<{ id: string; value: Settings } | undefined>('settings', 'readonly', s => s.get('main')))?.value ?? { proteinTarget: 90, calorieTarget: 2700 }
export const putSettings = (value: Settings) => request<IDBValidKey>('settings', 'readwrite', s => s.put({ id: 'main', value }))
export const getAllDays = () => request<DayLog[]>('days', 'readonly', s => s.getAll())

export async function importBackup(backup: Backup) {
  if (backup?.version !== 1 || !Array.isArray(backup.days) || !backup.settings) throw new Error('This file is not a valid Daywell backup.')
  await putSettings(backup.settings)
  for (const day of backup.days) await putDay(day)
}

export function localDate(date = new Date()) {
  const y = date.getFullYear(), m = String(date.getMonth() + 1).padStart(2, '0'), d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function score(day: DayLog) {
  const possible = 120 + (isGymDay(day.date) ? 25 : 0)
  const earned = day.meals.filter(Boolean).length * 10 + Number(day.protein) * 20 + Number(day.gym) * (isGymDay(day.date) ? 25 : 0) + Number(day.football) * 15 + Number(day.study) * 25 + Number(day.sleep) * 30
  return { earned, possible, percent: earned / possible }
}

export function isGymDay(date: string) {
  const weekday = new Date(`${date}T12:00:00`).getDay()
  return weekday === 1 || weekday === 3 || weekday === 5
}

export function streakFrom(days: DayLog[], today: string) {
  const byDate = new Map(days.map(day => [day.date, day]))
  let cursor = new Date(`${today}T12:00:00`)
  if ((byDate.get(today) ? score(byDate.get(today)!).percent >= .7 : false) === false) cursor.setDate(cursor.getDate() - 1)
  let streak = 0
  while (true) {
    const key = localDate(cursor)
    const day = byDate.get(key)
    if (!day || score(day).percent < .7) break
    streak++
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

export const emptyDay = (date: string): DayLog => ({ date, meals: [false, false, false], protein: false, gym: false, football: false, study: false, sleep: false })
