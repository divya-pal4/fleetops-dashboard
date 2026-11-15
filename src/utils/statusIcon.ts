import type { VehicleStatus } from '../types/database'
import { STATUS_META } from './status'

// Each status has its own SHAPE plus a glyph, so status is never conveyed by
// colour alone (map markers, legend, badges and the status summary share this).
//   Active      filled circle + direction arrow
//   Idle        rounded square + pause bars
//   Offline     hollow circle + slash
//   Maintenance diamond + plus
const INK = '#0a0f1a'

function shape(status: VehicleStatus, color: string): string {
  switch (status) {
    case 'active':
      return `<circle cx="12" cy="12" r="10" fill="${color}" stroke="${INK}" stroke-width="1.5"/><path d="M12 5.5 17.5 17.5 12 14.8 6.5 17.5Z" fill="${INK}"/>`
    case 'idle':
      return `<rect x="2.5" y="2.5" width="19" height="19" rx="4.5" fill="${color}" stroke="${INK}" stroke-width="1.5"/><rect x="7.5" y="7" width="3" height="10" rx="0.8" fill="${INK}"/><rect x="13.5" y="7" width="3" height="10" rx="0.8" fill="${INK}"/>`
    case 'offline':
      return `<circle cx="12" cy="12" r="9.5" fill="${INK}" stroke="${color}" stroke-width="2.5"/><path d="M7.5 16.5 16.5 7.5" stroke="${color}" stroke-width="2.5" stroke-linecap="round"/>`
    case 'maintenance':
      return `<path d="M12 1.8 22.2 12 12 22.2 1.8 12Z" fill="${color}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/><path d="M12 7v10M7 12h10" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`
  }
}

export function statusIconSvg(status: VehicleStatus, size: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" focusable="false">${shape(status, STATUS_META[status].color)}</svg>`
}
