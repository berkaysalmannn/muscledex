import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Dialog, { Confirm } from '../components/Dialog'
import Icon from '../components/Icon'
import { EXERCISE_BY_ID } from '../lib/data'
import { exportProgram } from '../lib/exportPdf'
import { sessionEffort, sessionMinutes } from '../lib/stimulus'
import { todayIndex, weekdays } from '../lib/week'
import { plannedDay, usePrograms, type Program } from '../store/programs'
import { useUi } from '../store/ui'
import EffortBar from './EffortBar'

const scores = (id: string) => EXERCISE_BY_ID[id]?.m

/** One program in the table: its name, and when open a row for every training day. */
export default function ProgramCard({ program, open, onToggle, onMessage }: { program: Program; open: boolean; onToggle: () => void; onMessage: (text: string) => void }) {
  const { t, i18n } = useTranslation()
  const { duplicate, remove, rename, setActive } = usePrograms()
  const openDay = useUi((s) => s.openDay)
  const [dialog, setDialog] = useState<'menu' | 'day' | 'delete' | null>(null)
  const name = program.name || t('prog.untitled')
  const short = weekdays(i18n.language, 'short')
  const long = weekdays(i18n.language, 'long')
  const days = program.days.map((d, i) => ({ d, i })).filter(({ d }) => !d.rest && d.items.length)
  const go = (i: number) => {
    setActive(program.id)
    openDay(i)
  }
  const item = 'flex min-h-12 w-full items-center text-left font-medium'

  return (
    <li className={`overflow-hidden rounded-[var(--radius-m)] border bg-surface ${open ? 'border-accent' : 'border-line'}`}>
      <div className="flex items-center">
        <button className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-3 pl-4 text-left" aria-expanded={open} onClick={onToggle}>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-lg font-semibold">{name}</span>
            <span className="block text-sm text-muted">{t('prog.daysPerWeek', { count: days.length })}</span>
          </span>
          <Icon name="down" className={`size-5 shrink-0 text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
        <button className="tap grid shrink-0 place-items-center px-3 text-muted" aria-label={t('prog.menu', { name })} onClick={() => setDialog('menu')}>
          <Icon name="dots" className="size-6" />
        </button>
      </div>

      {open && (
        <div className="border-t border-line">
          {days.length === 0 && <p className="px-4 pt-4 text-muted">{t('prog.noDays')}</p>}
          <ul className="divide-y divide-line">
            {days.map(({ d, i }) => {
              const efforts = plannedDay(d)
              const effort = sessionEffort(efforts, scores)
              return (
                <li key={i}>
                  <button className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left" onClick={() => go(i)}>
                    <span
                      className={`grid w-12 shrink-0 place-items-center rounded-[var(--radius-s)] py-1.5 text-sm font-medium ${i === todayIndex() ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-muted'}`}
                      title={i === todayIndex() ? t('prog.today') : undefined}
                    >
                      {short[i]}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{d.name || long[i]}</span>
                      <span className="flex flex-wrap gap-x-3 text-sm text-muted tabular-nums">
                        <span>{t('ex.count', { count: d.items.length })}</span>
                        <span>{t('prog.minutes', { count: sessionMinutes(efforts) })}</span>
                        <span>{t(`prog.effort${effort}`)}</span>
                      </span>
                      <EffortBar value={effort} className="mt-1" />
                    </span>
                    <Icon name="right" className="size-5 shrink-0 text-muted" />
                  </button>
                </li>
              )
            })}
          </ul>
          <button className="tap flex w-full items-center gap-2 border-t border-line px-4 font-medium text-accent" onClick={() => setDialog('day')}>
            <Icon name="plus" className="size-5" />
            {t('prog.addDay')}
          </button>
        </div>
      )}

      {dialog === 'day' && (
        <Dialog title={t('prog.pickDay')} onClose={() => setDialog(null)}>
          <ul className="divide-y divide-line overflow-y-auto px-5 pb-5">
            {long.map((d, i) => (
              <li key={d}>
                <button className={item} onClick={() => go(i)}>
                  <span className="flex-1">{d}</span>
                  <span className="text-sm font-normal text-muted">{program.days[i].rest ? t('prog.restDay') : t('ex.count', { count: program.days[i].items.length })}</span>
                </button>
              </li>
            ))}
          </ul>
        </Dialog>
      )}
      {dialog === 'menu' && (
        <Dialog title={name} onClose={() => setDialog(null)}>
          <div className="overflow-y-auto px-5 pb-5">
            <label className="block text-sm text-muted">
              {t('prog.name')}
              <input
                value={program.name}
                maxLength={80}
                placeholder={t('prog.untitled')}
                onChange={(e) => rename(program.id, e.target.value)}
                className="tap mt-1 w-full rounded-[var(--radius-s)] border border-line bg-surface-2 px-3 text-base text-ink placeholder:text-muted"
              />
            </label>
            <ul className="mt-3 divide-y divide-line">
              <li>
                <button
                  className={item}
                  onClick={() => {
                    duplicate(program.id, t('prog.copyName', { name }).slice(0, 80))
                    setDialog(null)
                  }}
                >
                  {t('prog.copy')}
                </button>
              </li>
              <li>
                <button
                  className={item}
                  onClick={() => {
                    setDialog(null)
                    exportProgram(program, name).catch(() => onMessage(t('prog.exportFailed')))
                  }}
                >
                  {t('prog.export')}
                </button>
              </li>
              <li>
                <button className={item} onClick={() => setDialog('delete')}>
                  {t('prog.delete')}
                </button>
              </li>
            </ul>
          </div>
        </Dialog>
      )}
      {dialog === 'delete' && (
        <Confirm title={t('prog.deleteTitle')} body={t('prog.deleteBody', { name })} action={t('prog.delete')} onYes={() => remove(program.id)} onClose={() => setDialog(null)} />
      )}
    </li>
  )
}
