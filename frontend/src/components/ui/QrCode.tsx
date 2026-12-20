import { useMemo } from 'react'
import { encode } from 'uqr'

interface QrCodeProps {
  value: string
  size?: number
  label: string
  className?: string
}

/** A real, scannable QR code drawn as one SVG path (sharp at any size, prints well). */
export function QrCode({ value, size = 220, label, className }: QrCodeProps) {
  const { path, n } = useMemo(() => {
    const qr = encode(value, { ecc: 'M', border: 2 })
    let d = ''
    qr.data.forEach((row, y) =>
      row.forEach((dark, x) => {
        if (dark) d += `M${x} ${y}h1v1h-1z`
      }),
    )
    return { path: d, n: qr.size }
  }, [value])

  return (
    <svg width={size} height={size} viewBox={`0 0 ${n} ${n}`} role="img" aria-label={label} className={className} shapeRendering="crispEdges">
      <rect width={n} height={n} fill="#fff" />
      <path d={path} fill="#0A1A3F" />
    </svg>
  )
}
