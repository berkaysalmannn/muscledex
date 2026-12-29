import { EFFORT_STEPS } from '../lib/stimulus'

/** Five steps; the word next to it says the same for screen readers. */
export default function EffortBar({ value, className = '' }: { value: number; className?: string }) {
  return (
    <span className={`inline-flex gap-1 ${className}`} aria-hidden>
      {Array.from({ length: EFFORT_STEPS }, (_, i) => (
        <span key={i} className={`h-1 w-4 rounded-full ${i < value ? 'bg-accent' : 'bg-line'}`} />
      ))}
    </span>
  )
}
