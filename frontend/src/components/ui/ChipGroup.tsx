import { cn } from '../../lib/cn'

interface ChipGroupProps<T extends string> {
  label: string
  options: readonly { value: T; label: string }[]
  value: T | null
  onChange: (value: T) => void
}

/** A question with pill-shaped answers; exactly one can be picked (radio group). */
export function ChipGroup<T extends string>({ label, options, value, onChange }: ChipGroupProps<T>) {
  return (
    <fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
      <legend className="mb-2.5 p-0 text-[15px] font-bold">{label}</legend>
      <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
        {options.map((option) => {
          const selected = option.value === value
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(option.value)}
              className={cn(
                'cursor-pointer rounded-full px-3.5 py-2.5 text-sm font-semibold transition',
                selected
                  ? 'border-[1.5px] border-blue-600 bg-blue-100 text-[#1e3a8a]'
                  : 'border border-[#d3d9e6] bg-white text-ink shadow-[var(--shadow-card)] hover:border-blue-500',
              )}
            >
              {option.label}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
