import { describe, expect, it } from 'vitest'
import { sessionEffort, stimulusLevel, weekStimulus, type Effort } from './stimulus'

const m = () => ({ lats: 9, biceps: 5, forearm: 2 })
const sets = (n: number, rir: number | null = 1, reps = 10): Effort[] => [{ exId: 'x', sets: n, reps, rir }]

describe('weekStimulus', () => {
  it('counts main muscles fully, helpers half and light work not at all', () => {
    const v = weekStimulus([sets(4)], m)
    expect(v.lats).toEqual({ sets: 4, load: 4.4, days: 1, rir: 1 })
    expect(v.biceps.sets).toBe(2)
    expect(v.forearm).toBeUndefined()
  })
  it('values sets near failure more', () => {
    const at = [0, 1, 2, 3, 4, 5].map((rir) => weekStimulus([sets(4, rir)], m).lats.sets)
    ;[4, 4, 3.8, 3.4, 2.8, 2].forEach((x, i) => expect(at[i]).toBeCloseTo(x))
  })
  it('gives more for the same sets over two days', () => {
    const one = weekStimulus([sets(16)], m).lats
    const two = weekStimulus([sets(8), sets(8)], m).lats
    expect(one.sets).toBe(13.5)
    expect(two).toMatchObject({ sets: 16, days: 2 })
    expect([stimulusLevel(one), stimulusLevel(two)]).toEqual(['high', 'high'])
  })
  it('colours by the limits found in research', () => {
    const level = (perDay: number, days: number) => stimulusLevel(weekStimulus(Array.from({ length: days }, () => sets(perDay)), m).lats)
    expect([level(3, 1), level(4, 1), level(9, 1), level(10, 1), level(9, 3), level(31, 1), level(8, 4)]).toEqual(['low', 'mid', 'mid', 'high', 'high', 'over', 'over'])
    expect(stimulusLevel(undefined)).toBe('none')
  })
  it('judges one day by the limits of a day', () => {
    const level = (n: number, rir = 2) => stimulusLevel(weekStimulus([sets(n, rir)], m).lats, 'day')
    expect([level(1), level(3), level(6), level(11), level(12)]).toEqual(['low', 'mid', 'high', 'high', 'over'])
  })
  it('reaches too much sooner when every set goes to failure', () => {
    const week = (rir: number) => stimulusLevel(weekStimulus([sets(9, rir), sets(9, rir), sets(9, rir)], m).lats)
    expect([week(0), week(1), week(2)]).toEqual(['over', 'high', 'high'])
    expect(stimulusLevel(weekStimulus([sets(10, 0)], m).lats, 'day')).toBe('over')
  })
  it('counts very short rests a little less', () => {
    expect(weekStimulus([[{ ...sets(4)[0], rest: 30 }]], m).lats.sets).toBeCloseTo(3.6)
  })
  it('rates a session from 1 to 5', () => {
    expect([[], sets(3, 2), sets(15, 2), sets(24, 0)].map((d) => sessionEffort(d, m))).toEqual([0, 1, 2, 4])
  })
  it('keeps an unrecorded RIR out of the average', () => {
    expect(weekStimulus([[...sets(2, null), ...sets(2, 0)]], m).lats.rir).toBe(0)
    expect(weekStimulus([sets(2, null)], m).lats.rir).toBeNull()
  })
})
