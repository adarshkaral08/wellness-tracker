import { useEffect, useMemo, useState } from 'react'
import { Activity, Apple, BookOpen, Check, ChevronRight, CircleHelp, Dumbbell, Flame, Footprints, Moon, Settings2, ShieldCheck, Sparkles, Sun, Trophy, Utensils, X } from 'lucide-react'
import { emptyDay, getAllDays, getDay, getSettings, isGymDay, localDate, putDay, putSettings, score, streakFrom, type DayLog, type Settings } from '../data'

const longWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export default function App() {
  const today = localDate()
  const [day, setDay] = useState<DayLog>(emptyDay(today))
  const [allDays, setAllDays] = useState<DayLog[]>([])
  const [settings, setSettings] = useState<Settings>({ proteinTarget: 90, calorieTarget: 2700 })
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [ready, setReady] = useState(false)
  const [tab, setTab] = useState('Today')

  useEffect(() => {
    Promise.all([getDay(today), getAllDays(), getSettings()]).then(([saved, days, prefs]) => {
      setDay(saved ?? emptyDay(today)); setAllDays(days); setSettings(prefs); setReady(true)
    }).catch(() => { setNotice('Storage is unavailable in this browser.'); setReady(true) })
  }, [today])

  const points = score(day)
  const streak = useMemo(() => streakFrom(allDays, today), [allDays, today])
  const dateObj = new Date(`${today}T12:00:00`)
  const dateLabel = `${longWeek[dateObj.getDay()]}, ${dateObj.toLocaleDateString('en-IN', { month: 'long', day: 'numeric' })}`

  async function save(next: DayLog) {
    setDay(next); setAllDays(prev => [...prev.filter(d => d.date !== today), next])
    try { await putDay(next) } catch { setNotice('Could not save. Check browser storage settings.') }
  }

  function toggle(key: keyof Omit<DayLog, 'date' | 'meals'>) {
    void save({ ...day, [key]: !day[key] })
  }

  function toggleMeal(index: number) {
    const meals = [...day.meals] as DayLog['meals']; meals[index] = !meals[index]
    void save({ ...day, meals })
  }

  async function savePrefs(next: Settings) {
    setSettings(next); setSettingsOpen(false)
    try { await putSettings(next); setNotice('Your targets are saved.') } catch { setNotice('Could not save targets.') }
  }

  async function exportBackup() {
    const data = { version: 1 as const, settings, days: await getAllDays() }
    download(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), `daywell-backup-${today}.json`)
    setNotice('Backup downloaded.')
  }

  async function restoreBackup(file?: File) {
    if (!file) return
    try {
      const parsed = JSON.parse(await file.text())
      if (parsed?.version !== 1 || !Array.isArray(parsed.days) || !parsed.settings) throw new Error()
      const db = await import('../data')
      await db.importBackup(parsed)
      setSettings(await getSettings()); setAllDays(await getAllDays()); setDay((await getDay(today)) ?? emptyDay(today))
      setNotice('Backup restored on this device.')
    } catch { setNotice('That backup could not be imported.') }
  }

  const items = [
    { label: 'Meals', detail: `${day.meals.filter(Boolean).length} of 3 logged`, icon: Utensils, done: day.meals.every(Boolean), kind: 'meals' as const },
    { label: 'Protein target', detail: `${settings.proteinTarget} g daily goal`, icon: Apple, done: day.protein, kind: 'protein' as const },
    ...(isGymDay(today) ? [{ label: 'Gym session', detail: 'Planned today · 3 days a week', icon: Dumbbell, done: day.gym, kind: 'gym' as const }] : []),
    { label: 'Football', detail: 'Practice · 6:30–9:30 PM', icon: Footprints, done: day.football, kind: 'football' as const },
    { label: 'Focused study', detail: 'One intentional study block', icon: BookOpen, done: day.study, kind: 'study' as const },
    { label: 'Sleep on time', detail: 'Wind down for 11 PM', icon: Moon, done: day.sleep, kind: 'sleep' as const },
  ]

  async function act(item: typeof items[number]) {
    if (item.kind === 'meals') { const index = day.meals.findIndex(v => !v); toggleMeal(index === -1 ? 0 : index); return }
    toggle(item.kind)
  }

  return <main className="app-shell">
    <header className="topbar">
      <a className="brand" href="#today" aria-label="Daywell home"><span className="brand-mark"><Activity size={19}/></span><span>daywell<span className="brand-period">.</span></span></a>
      <div className="top-actions"><div className="points-pill" aria-label={`${points.earned} gold points`}><span className="coin">✳</span><strong>{points.earned}</strong><span className="pts-label">pts</span></div><button className="icon-button" onClick={() => setSettingsOpen(true)} aria-label="Settings"><Settings2 size={18}/></button></div>
    </header>

    {tab === 'Today' ? <>
      <section className="greeting"><div className="date-kicker"><Sun size={14}/>{dateLabel}</div><h1>Make today<br/><em>count.</em></h1><p>A little progress, repeated, adds up.</p></section>

      <section className="score-card" aria-label="Today's progress">
        <div className="score-top"><div><span className="eyebrow">DAILY MOMENTUM</span><div className="score-line"><strong>{Math.round(points.percent * 100)}<small>%</small></strong><span>of today<br/>in the bag</span></div></div><div className="streak-chip"><Flame size={16}/><strong>{streak}</strong><span>day streak</span></div></div>
        <div className="meter"><span style={{ width: `${Math.min(100, Math.round(points.percent * 100))}%` }}/></div>
        <div className="score-foot"><span>{points.earned} of {points.possible} possible points</span><span>{Math.max(0, Math.ceil(points.possible * .7) - points.earned)} to streak</span></div>
      </section>

      <section className="checklist-section"><div className="section-heading"><div><span className="eyebrow">YOUR DAILY RHYTHM</span><h2>Keep your promises</h2></div><span className="done-count">{items.filter(i => i.done).length}/{items.length}</span></div>
        <div className="checklist">{items.map(item => <button className={`check-row${item.done ? ' is-done' : ''}`} key={item.kind} onClick={() => void act(item)} aria-pressed={item.done}><span className="check-icon"><item.icon size={18}/></span><span className="check-copy"><strong>{item.label}</strong><small>{item.detail}</small></span>{item.kind === 'meals' ? <span className="meal-dots">{day.meals.map((v, i) => <i key={i} className={v ? 'filled' : ''}/>)}</span> : <span className="check-mark">{item.done && <Check size={15}/>}</span>}</button>)}</div>
      </section>

      <section className="target-strip"><div className="target-symbol"><Sparkles size={17}/></div><div className="target-copy"><strong>Today’s targets</strong><span>{settings.calorieTarget.toLocaleString()} kcal <i/> {settings.proteinTarget} g protein</span></div><button onClick={() => setSettingsOpen(true)} aria-label="Edit targets"><ChevronRight size={19}/></button></section>
      <section className="nudge"><div className="nudge-icon"><Trophy size={18}/></div><p><strong>Keep your streak gentle.</strong> Rest days count when you reach 70% of the points available today.</p></section>
    </> : <section className="coming"><div className="coming-mark"><CircleHelp size={24}/></div><span className="eyebrow">ON THE WAY</span><h2>{tab} is coming next</h2><p>We’re building this in phases. Your Today checklist is ready to use now.</p><button className="primary-button" onClick={() => setTab('Today')}>Back to today</button></section>}

    <div className="privacy"><ShieldCheck size={14}/><span>Your data stays on this device</span><button onClick={() => void exportBackup()}>Export backup</button><label className="restore-link">Import<input type="file" accept="application/json,.json" onChange={e => { void restoreBackup(e.target.files?.[0]); e.target.value = '' }}/></label></div>
    <nav className="bottom-nav" aria-label="Main navigation">{[{ name: 'Today', icon: Sun }, { name: 'Meals', icon: Apple }, { name: 'Study', icon: BookOpen }, { name: 'Sleep', icon: Moon }, { name: 'Gym', icon: Dumbbell }].map(entry => <button key={entry.name} className={tab === entry.name ? 'nav-active' : ''} onClick={() => setTab(entry.name)}><entry.icon size={19}/><span>{entry.name}</span></button>)}</nav>
    {settingsOpen && <div className="modal-backdrop" onClick={() => setSettingsOpen(false)}><section className="settings-modal" onClick={e => e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">YOUR BASELINE</span><h2>Daily targets</h2></div><button className="icon-button" onClick={() => setSettingsOpen(false)} aria-label="Close"><X size={18}/></button></div><TargetInput label="Protein" unit="g / day" value={settings.proteinTarget} onChange={v => setSettings({ ...settings, proteinTarget: v })}/><TargetInput label="Calories" unit="kcal / day" value={settings.calorieTarget} onChange={v => setSettings({ ...settings, calorieTarget: v })}/><p className="modal-note">These are starting points. You can adjust them any time.</p><button className="primary-button full" onClick={() => void savePrefs(settings)}>Save targets</button></section></div>}
    {notice && <button className="toast" onClick={() => setNotice('')}>{notice}<X size={14}/></button>}
    {!ready && <div className="loading"><span className="spinner"/>Opening your day…</div>}
  </main>
}

function TargetInput({ label, unit, value, onChange }: { label: string; unit: string; value: number; onChange: (v: number) => void }) {
  return <label className="target-input"><span><strong>{label}</strong><small>{unit}</small></span><input type="number" min="0" value={value} onChange={e => onChange(Math.max(0, Number(e.target.value)))}/></label>
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob), a = document.createElement('a')
  a.href = url; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
}
