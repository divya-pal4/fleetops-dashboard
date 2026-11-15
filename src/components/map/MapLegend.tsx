import { StatusIcon } from '../ui/StatusIcon'
import { STATUS_META, STATUS_ORDER } from '../../utils/status'

// Compact legend overlaid on the map. Same glyphs as the markers.
export function MapLegend() {
  return (
    <ul
      aria-label="Map legend"
      className="absolute bottom-6 left-3 z-[800] grid grid-cols-2 gap-x-4 gap-y-1 rounded-md border bg-panel/95 px-2.5 py-2 text-xs text-fg sm:flex sm:gap-x-3"
    >
      {STATUS_ORDER.map((s) => (
        <li key={s} className="flex items-center gap-1.5">
          <StatusIcon status={s} size={14} />
          {STATUS_META[s].label}
        </li>
      ))}
    </ul>
  )
}
