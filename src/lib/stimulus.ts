/**
 * Weekly effective sets per muscle, counted the way current training research counts them:
 * - a set counts 1 for a main muscle and 0.5 for a helping one ("fractional sets", Pelland et al.)
 * - sets nearer to failure build more muscle (Robinson et al. 2024)
 * - beyond about 11 sets for a muscle in one day, more sets add little (Remmert et al.)
 * - sets taken to failure tire a muscle far more than sets stopped short of it (Refalo et al. 2023)
 * - rests under a minute cost a little growth (Singer et al. 2024)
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
/** What a set costs to recover from. Failure costs most although it builds hardly more than stopping just before it. */
const RIR_FATIGUE = [1.2, 1.1, 1, 0.9, 0.8, 0.7]
const DAY_LIMIT = 11
const OVER_LIMIT = 0.5
/**
 * min: fewer sets rarely give growth that can be measured. goal: solid work. max: above this, studies no longer
 * find more growth, while the need for recovery goes on rising. A day is half a week's goal, as in two days a week.
 */
export type Span = 'week' | 'day'
const LIMITS: Record<Span, { min: number; goal: number; max: number }> = {
  week: { min: 4, goal: 10, max: 30 },
  day: { min: 2, goal: 5, max: 11 },
}

export interface Effort {
  exId: string
  sets: number
  reps: number
  /** null when it was not recorded; counted as the default. */
  rir: number | null
  /** Seconds between sets, when known. */
  rest?: number
}
export interface Stimulus {
  /** Effective sets in the week. */
  sets: number
  /** What there is to recover from: every set, dearer the closer to failure. */
  load: number
  /** Different days the muscle was trained on. */
  days: number
  /** Average of the recorded RIR values, null when there are none. */
  rir: number | null
}

const share = (score: number) => (score >= 7 ? 1 : score >= 4 ? 0.5 : 0)
/** Very heavy triples and very long sets do less per set than 6-30 reps. */
const repWeight = (reps: number) => (reps < 6 ? Math.max(0, reps) / 6 : reps > 30 ? 0.5 : 1)
const restWeight = (rest?: number) => (rest !== undefined && rest < 60 ? 0.9 : 1)

/** One list of efforts per training day. */
export function weekStimulus(days: Effort[][], scores: (exId: string) => Record<string, number> | undefined): Record<string, Stimulus> {
  const week: Record<string, Stimulus & { rirSum: number; rirSets: number }> = {}
  for (const day of days) {
    const today: Record<string, number> = {}
    const cost: Record<string, number> = {}
    for (const e of day) {
      const weight = e.sets * RIR_WEIGHT[e.rir ?? RIR_DEFAULT] * repWeight(e.reps) * restWeight(e.rest)
      for (const [muscle, score] of Object.entries(scores(e.exId) ?? {})) {
        const part = share(score)
        if (!part || weight <= 0) continue
        const w = (week[muscle] ??= { sets: 0, load: 0, days: 0, rir: null, rirSum: 0, rirSets: 0 })
        today[muscle] = (today[muscle] ?? 0) + weight * part
        cost[muscle] = (cost[muscle] ?? 0) + e.sets * RIR_FATIGUE[e.rir ?? RIR_DEFAULT] * part
        if (e.rir !== null) {
          w.rirSum += e.rir * e.sets * part
          w.rirSets += e.sets * part
        }
      }
    }
    for (const [muscle, sets] of Object.entries(today)) {
      week[muscle].sets += Math.min(sets, DAY_LIMIT) + Math.max(0, sets - DAY_LIMIT) * OVER_LIMIT
      week[muscle].load += cost[muscle]
      week[muscle].days++
    }
  }
  return Object.fromEntries(
    Object.entries(week).map(([m, w]) => [m, { sets: w.sets, load: w.load, days: w.days, rir: w.rirSets ? w.rirSum / w.rirSets : null }]),
  )
}

export function stimulusLevel(s: Stimulus | undefined, span: Span = 'week'): Level {
  if (!s || s.sets <= 0) return 'none'
  const { min, goal, max } = LIMITS[span]
  // One decimal is enough; it keeps rounding errors from moving a muscle to another colour.
  const round = (x: number) => Math.round(x * 10) / 10
  if (round(s.load) > max) return 'over'
  const sets = round(s.sets)
  return sets >= goal ? 'high' : sets >= min ? 'mid' : 'low'
}

export const EFFORT_STEPS = 5
/** How hard a whole session is, 1 to 5: sets, closeness to failure and how much of the body each exercise loads. */
export function sessionEffort(day: Effort[], scores: (exId: string) => Record<string, number> | undefined): number {
  const cost = day.reduce((sum, e) => {
    const main = Object.values(scores(e.exId) ?? {}).filter((x) => share(x) === 1).length
    return sum + e.sets * RIR_FATIGUE[e.rir ?? RIR_DEFAULT] * (main >= 3 ? 1.2 : main === 2 ? 1 : 0.85)
  }, 0)
  return cost <= 0 ? 0 : 1 + [8, 14, 20, 26].filter((x) => cost >= x).length
}

/** Rough length of a session in minutes: the sets, the rests and a minute to change exercise. */
export const sessionMinutes = (day: Effort[]) =>
  Math.round(day.reduce((sum, e) => sum + e.sets * e.reps * 3.5 + Math.max(0, e.sets - 1) * (e.rest ?? 90) + 60, 0) / 60)
