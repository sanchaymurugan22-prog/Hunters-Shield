import { useId } from 'react'
import { cn } from '../../lib/cn'

interface ToggleProps {
  label: string
  description?: string
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
}

/** An on/off switch with its label, for settings rows. */
export function Toggle({ label, description, checked, onChange, disabled }: ToggleProps) {
  const id = useId()
  return (
    <div className="flex items-center gap-4 py-3">
      <span className="flex flex-1 flex-col">
        <label htmlFor={id} className="font-bold">
          {label}
        </label>
        {description ? <span className="text-sm text-ink-muted">{description}</span> : null}
      </span>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative h-7 w-12 shrink-0 cursor-pointer rounded-full border-0 transition disabled:opacity-50',
          checked ? 'bg-safe' : 'bg-[#cfd5e2]',
        )}
      >
        <span
          aria-hidden
          className={cn(
            'absolute top-1 left-1 size-5 rounded-full bg-white shadow transition-transform',
            checked && 'translate-x-5',
          )}
        />
      </button>
    </div>
  )
}
