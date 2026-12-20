import { cn } from '../../lib/cn'

interface SegmentedProps<T extends string> {
  label: string
  options: readonly { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}

/** A pill-shaped switch between a few views (Contact · UPI ID · Phone). */
export function Segmented<T extends string>({ label, options, value, onChange }: SegmentedProps<T>) {
  return (
    <div role="tablist" aria-label={label} className="grid rounded-2xl bg-surface-soft p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => {
        const selected = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(o.value)}
            className={cn(
              'cursor-pointer rounded-xl border-0 py-2.5 text-sm font-bold transition',
              selected ? 'bg-white text-ink shadow-[0_2px_8px_-2px_rgb(10_26_63/0.15)]' : 'bg-transparent text-ink-muted hover:text-ink',
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
