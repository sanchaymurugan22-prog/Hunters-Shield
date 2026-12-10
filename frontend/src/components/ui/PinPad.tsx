import { Delete } from 'lucide-react'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../lib/cn'

interface PinPadProps {
  length: number
  value: string
  onChange: (value: string) => void
  /** Shake the dots and colour them red, e.g. when two PINs do not match. */
  error?: boolean
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'] as const

/**
 * PIN dots and a number pad. Works with touch, mouse and the keyboard (digits and Backspace).
 * The digits are never shown on screen.
 */
export function PinPad({ length, value, onChange, error }: PinPadProps) {
  const { t } = useTranslation()

  const press = (key: string) => {
    if (key === 'del') onChange(value.slice(0, -1))
    else if (value.length < length) onChange(value + key)
  }

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key)
      else if (e.key === 'Backspace') press('del')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="flex flex-col gap-6">
      <div
        role="status"
        aria-label={t('pin.entered', { count: value.length, total: length })}
        className={cn('flex justify-center gap-4 py-2', error && 'animate-[hs-shake_0.4s]')}
      >
        {Array.from({ length }, (_, i) => (
          <span
            key={i}
            className={cn(
              'size-4 rounded-full transition',
              error ? 'bg-danger-600' : i < value.length ? 'bg-brand scale-110' : 'border-2 border-[#c5ccda]',
            )}
          />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-x-4 gap-y-2.5 px-3">
        {KEYS.map((key, i) =>
          key === '' ? (
            <span key={i} />
          ) : (
            <button
              key={i}
              type="button"
              onClick={() => press(key)}
              aria-label={key === 'del' ? t('pin.delete') : key}
              className={cn(
                'flex h-15 cursor-pointer items-center justify-center rounded-[18px] border-0 text-[26px] font-semibold text-ink transition active:scale-95',
                key === 'del' ? 'bg-transparent' : 'bg-surface-soft hover:bg-blue-100',
              )}
            >
              {key === 'del' ? <Delete size={26} aria-hidden /> : key}
            </button>
          ),
        )}
      </div>
    </div>
  )
}
