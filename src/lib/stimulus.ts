/**
 * Weekly effective sets per muscle, counted the way current training research counts them:
 * - a set counts 1 for a main muscle and 0.5 for a helping one ("fractional sets", Pelland et al.)
 * - sets nearer to failure build more muscle (Robinson et al. 2024)
 * - beyond about 11 sets for a muscle in one day, more sets add little (Remmert et al.)
 * - how many days the sets are spread over has no clear effect of its own (Pelland et al.)
 * The exact weights below are our own reading of those trends, not measured constants.
 * Sources and the reasons for the colour limits: docs/VOLUME-SCIENCE.md
 */
import type { Level } from './muscleColor'

/** Reps in reserve. The highest value means "that many or more". */
export const RIR_MAX = 5
export const RIR_DEFAULT = 2
export const rirText = (rir: number) => (rir >= RIR_MAX ? `${RIR_MAX}+` : `${rir}`)
export const cleanRir = (x: unknown): number | null =>
  typeof x === 'number' && Number.isFinite(x) ? Math.min(RIR_MAX, Math.max(0, Math.round(x))) : null

const RIR_WEIGHT = [1, 1, 0.95, 0.85, 0.7, 0.5]
const DAY_LIMIT = 11
const OVER_LIMIT = 0.5
/** Fewer weekly sets than this rarely give growth that can be measured. */
export const MIN_SETS = 4
/** From here on a muscle gets a solid week of work. */
export const GOAL_SETS = 10
/** Above this, studies no longer find more growth, while the need for recovery goes on rising. */
export const MAX_SETS = 30

export interface Effort {
  exId: string
  sets: number
  reps: number
  /** null when it was not recorded; counted as the default. */
  rir: number | null
}
export interface Stimulus {
  /** Effective sets in the week. */
  sets: number
  /** The same without the daily limit: work that no longer builds muscle must still be recovered from. */
  total: number
  /** Different days the muscle was trained on. */
  days: number
  /** Average of the recorded RIR values, null when there are none. */
  rir: number | null
}

const share = (score: number) => (score >= 7 ? 1 : score >= 4 ? 0.5 : 0)
/** Very heavy triples and very long sets do less per set than 6-30 reps. */
const repWeight = (reps: number) => (reps < 6 ? Math.max(0, reps) / 6 : reps > 30 ? 0.5 : 1)

/** One list of efforts per training day. */
export function weekStimulus(days: Effort[][], scores: (exId: string) => Record<string, number> | undefined): Record<string, Stimulus> {
  const week: Record<string, Stimulus & { rirSum: number; rirSets: number }> = {}
  for (const day of days) {
    const today: Record<string, number> = {}
    for (const e of day) {
      const weight = e.sets * RIR_WEIGHT[e.rir ?? RIR_DEFAULT] * repWeight(e.reps)
      for (const [muscle, score] of Object.entries(scores(e.exId) ?? {})) {
        const part = share(score)
        if (!part || weight <= 0) continue
        const w = (week[muscle] ??= { sets: 0, total: 0, days: 0, rir: null, rirSum: 0, rirSets: 0 })
        today[muscle] = (today[muscle] ?? 0) + weight * part
        if (e.rir !== null) {
          w.rirSum += e.rir * e.sets * part
          w.rirSets += e.sets * part
        }
      }
    }
    for (const [muscle, sets] of Object.entries(today)) {
      week[muscle].sets += Math.min(sets, DAY_LIMIT) + Math.max(0, sets - DAY_LIMIT) * OVER_LIMIT
      week[muscle].total += sets
      week[muscle].days++
    }
  }
  return Object.fromEntries(
    Object.entries(week).map(([m, w]) => [m, { sets: w.sets, total: w.total, days: w.days, rir: w.rirSets ? w.rirSum / w.rirSets : null }]),
  )
}

/** Judged as shown, with one decimal, so "10 sets" is never coloured as less. */
const shown = (x: number) => Math.round(x * 10) / 10

export function stimulusLevel(s: Stimulus | undefined): Level {
  if (!s || s.sets <= 0) return 'none'
  if (shown(s.total) > MAX_SETS) return 'over'
  const sets = shown(s.sets)
  return sets >= GOAL_SETS ? 'high' : sets >= MIN_SETS ? 'mid' : 'low'
}

/** The number to show next to the colour: all of the work once it is too much. */
export const shownSets = (s: Stimulus) => (stimulusLevel(s) === 'over' ? s.total : s.sets)
