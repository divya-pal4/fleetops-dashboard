import { BatteryMedium, Fuel } from 'lucide-react'
import type { EnergyType } from '../../types/database'

// Fuel or battery level. Colour only changes when the level is actually low.
export function EnergyBar({ level, type }: { level: number; type: EnergyType }) {
  const color = level < 15 ? '#f87171' : level < 25 ? '#fbbf24' : '#60a5fa'
  const Icon = type === 'battery' ? BatteryMedium : Fuel
  return (
    <div className="flex items-center gap-2" title={`${type === 'battery' ? 'Battery' : 'Fuel'} ${level}%`}>
      <Icon className="h-3.5 w-3.5 shrink-0 text-subtle" />
      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-raised">
        <div className="h-full rounded-full" style={{ width: `${level}%`, backgroundColor: color }} />
      </div>
      <span className="w-8 text-xs tabular-nums text-muted">{level}%</span>
    </div>
  )
}
