import type { VehicleStatus } from '../../types/database'
import { statusIconSvg } from '../../utils/statusIcon'

/** Status glyph (shape + colour). Pair it with a text label wherever it is shown. */
export function StatusIcon({ status, size = 12 }: { status: VehicleStatus; size?: number }) {
  return (
    <span
      className="inline-flex shrink-0"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: statusIconSvg(status, size) }}
    />
  )
}
