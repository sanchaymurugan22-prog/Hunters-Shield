import { useEffect, useId, useRef, type ReactNode } from 'react'

/** A short question over the payment screen. */
export function AskDialog({ icon, title, body, onClose, children }: { icon: ReactNode; title: string; body: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal?.()
  }, [])
  return (
    <dialog
      ref={ref}
      open={typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal ? true : undefined}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      className="m-auto w-[min(92vw,400px)] rounded-[28px] border-0 bg-white p-6 text-ink shadow-[var(--shadow-hero)] backdrop:bg-[rgb(7_13_46/0.6)]"
    >
      <div className="flex flex-col gap-5">
        <span className="flex size-14 items-center justify-center rounded-full bg-caution-100 text-caution-600">{icon}</span>
        <div className="flex flex-col gap-2">
          <h2 id={id} className="m-0 text-xl leading-7 font-extrabold">
            {title}
          </h2>
          <p className="m-0 text-[15px] leading-[22px] text-ink-muted">{body}</p>
        </div>
        {children}
      </div>
    </dialog>
  )
}
