import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import BodyAtlas from '../components/BodyAtlas'
import Legend from '../components/Legend'
import { EXERCISE_BY_ID } from '../lib/data'
import { sessionEffort, stimulusLevel, weekStimulus } from '../lib/stimulus'
import { plannedDay, type Day } from '../store/programs'
import { useSettings } from '../store/settings'
import EffortBar from './EffortBar'

const scores = (id: string) => EXERCISE_BY_ID[id]?.m

/** What one day does to the body: a front and back heat map and how hard the session is. */
export default function DayMap({ day }: { day: Day }) {
  const { t } = useTranslation()
  const theme = useSettings((s) => s.theme)
  const [levels, effort] = useMemo(() => {
    const efforts = plannedDay(day)
    const week = weekStimulus([efforts], scores)
    return [Object.fromEntries(Object.entries(week).map(([m, v]) => [m, stimulusLevel(v, 'day')])), sessionEffort(efforts, scores)] as const
  }, [day])

  return (
    <section aria-labelledby="day-map" className="mt-4 rounded-[var(--radius-m)] border border-line p-4">
      <div className="flex items-start justify-between gap-3">
        <h2 id="day-map" className="font-semibold">
          {t('prog.dayMap')}
        </h2>
        <div className="shrink-0 text-right">
          <p>
            <span className="text-sm text-muted">{t('prog.effort')}</span> <span className="font-semibold">{t(`prog.effort${effort}`)}</span>
          </p>
          <EffortBar value={effort} />
        </div>
      </div>
      <div className="mx-auto mt-2 grid max-w-sm grid-cols-2 gap-2">
        {(['front', 'back'] as const).map((v) => (
          <BodyAtlas key={v} view={v} size="sm" levels={levels} theme={theme} label={t(`map.${v}`)} />
        ))}
      </div>
      <Legend className="mt-3" kind="volume" />
      {Object.values(levels).includes('over') && <p className="mt-3 rounded-[var(--radius-s)] border border-m-over px-3 py-2">{t('volume.overDay')}</p>}
    </section>
  )
}
