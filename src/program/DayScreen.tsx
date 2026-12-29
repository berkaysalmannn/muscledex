import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import Icon from '../components/Icon'
import { sessionMinutes } from '../lib/stimulus'
import { weekdays } from '../lib/week'
import { plannedDay, usePrograms, type Item, type Program } from '../store/programs'
import { useUi } from '../store/ui'
import StartRow from '../workout/StartRow'
import DayList from './DayList'
import DayMap from './DayMap'
import ExercisePicker from './ExercisePicker'
import WeekVolume from './WeekVolume'

/** One day of a program: its heat map, its exercises and, last, the heat map of the whole week. */
export default function DayScreen({ program }: { program: Program }) {
  const { t, i18n } = useTranslation()
  const { updateDay, addItem, removeExercise } = usePrograms()
  const day = useUi((s) => s.programDay)
  const setDay = useUi((s) => s.setProgramDay)
  const setView = useUi((s) => s.setProgramView)
  const [picking, setPicking] = useState(false)
  // Exercises taken off in the open picker, so a mistaken tap gives their sets and notes back.
  const undone = useRef<Record<string, Item>>({})
  const page = useRef<HTMLDivElement>(null)
  const short = weekdays(i18n.language, 'short')
  const long = weekdays(i18n.language, 'long')
  const d = program.days[day]
  const works = !d.rest && d.items.length > 0

  useEffect(() => {
    page.current?.scrollTo({ top: 0 })
  }, [day])

  return (
    <div ref={page} className="h-full overflow-y-auto">
      <div className="mx-auto max-w-6xl px-4 pt-3 pb-12 sm:px-6">
        <button className="tap -ml-3 flex max-w-full items-center gap-1 rounded-full px-3 text-accent" onClick={() => setView('plan')}>
          <Icon name="left" className="size-5 shrink-0" />
          <span className="truncate">{program.name || t('prog.untitled')}</span>
        </button>

        <div role="group" aria-label={t('prog.days')} className="mt-1 grid grid-cols-7 gap-1">
          {program.days.map((x, i) => (
            <button
              key={i}
              aria-pressed={i === day}
              aria-label={`${long[i]}, ${x.rest ? t('prog.restDay') : t('ex.count', { count: x.items.length })}`}
              onClick={() => setDay(i)}
              className={`flex min-h-14 min-w-0 flex-col items-center justify-center rounded-[var(--radius-s)] ${i === day ? 'bg-accent text-accent-ink' : 'bg-surface-2'}`}
            >
              <span className="text-sm font-medium">{short[i]}</span>
              <span className={`text-sm tabular-nums ${i === day ? '' : 'text-muted'}`}>{x.rest || !x.items.length ? '–' : x.items.length}</span>
            </button>
          ))}
        </div>

        <div className="mt-4 flex items-center gap-3">
          <input
            value={d.name}
            maxLength={60}
            aria-label={t('prog.dayName')}
            onChange={(e) => updateDay(program.id, day, { name: e.target.value })}
            placeholder={long[day]}
            className="display -ml-2 min-w-0 flex-1 rounded-[var(--radius-s)] border border-transparent bg-transparent px-2 py-1 text-[2rem] text-ink placeholder:text-ink hover:border-line focus:border-line focus:bg-surface-2"
          />
          <label className="tap flex shrink-0 cursor-pointer items-center gap-2 text-muted">
            <input type="checkbox" checked={d.rest} onChange={(e) => updateDay(program.id, day, { rest: e.target.checked })} className="size-5 accent-[var(--accent)]" />
            {t('prog.restDay')}
          </label>
        </div>
        {works && (
          <p className="flex flex-wrap gap-x-3 text-muted tabular-nums">
            <span>{t('ex.count', { count: d.items.length })}</span>
            <span>{t('prog.setCount', { count: d.items.reduce((n, it) => n + it.sets, 0) })}</span>
            <span>{t('prog.minutes', { count: sessionMinutes(plannedDay(d)) })}</span>
          </p>
        )}

        <div className="grid grid-cols-[minmax(0,1fr)] gap-x-10 lg:grid-cols-[minmax(0,1fr)_380px]">
          <section aria-label={long[day]}>
            {works && <DayMap day={d} />}
            <StartRow day={works ? d : undefined} name={d.name || long[day]} />
            {d.rest ? (
              <p className="py-6 text-muted">{t('prog.restBody')}</p>
            ) : (
              <>
                <DayList key={`${program.id}-${day}`} programId={program.id} day={day} items={d.items} />
                <button
                  className="tap mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-accent-soft px-6 font-medium text-accent"
                  onClick={() => {
                    undone.current = {}
                    setPicking(true)
                  }}
                >
                  <Icon name="plus" className="size-5" />
                  {t('prog.addExercise')}
                </button>
              </>
            )}
          </section>
          <div className="mt-10 lg:mt-4">
            <WeekVolume program={program} />
          </div>
        </div>
      </div>

      {picking && (
        <ExercisePicker
          title={t('prog.addToDay', { day: weekdays(i18n.language, 'long', false)[day] })}
          selected={d.items.map((it) => it.exId)}
          onToggle={(id, on) => {
            if (on) return addItem(program.id, day, id, undone.current[id])
            const old = d.items.find((it) => it.exId === id)
            if (old) undone.current[id] = old
            removeExercise(program.id, day, id)
          }}
          onClose={() => setPicking(false)}
        />
      )}
    </div>
  )
}
