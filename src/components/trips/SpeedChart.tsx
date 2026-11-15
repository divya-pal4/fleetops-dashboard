import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { RoutePoint } from '../../types/database'

// Speed along a trip, from the persisted route points. Shown only where a trip
// is selected, because it answers a real question: where did the vehicle speed?
export function SpeedChart({ route, startedAt }: { route: RoutePoint[]; startedAt: string }) {
  const t0 = new Date(startedAt).getTime()
  const data = route.map((p) => ({
    minute: Math.round(((new Date(p.recorded_at).getTime() - t0) / 60000) * 10) / 10,
    speed: p.speed_kmph ?? 0,
  }))
  return (
    <div className="h-32">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="speedFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#1f2b44" vertical={false} />
          <XAxis dataKey="minute" tick={{ fill: '#66728c', fontSize: 11 }} tickLine={false} axisLine={false} unit=" m" />
          <YAxis tick={{ fill: '#66728c', fontSize: 11 }} tickLine={false} axisLine={false} domain={[0, (max: number) => Math.max(100, Math.ceil(max / 10) * 10)]} />
          <ReferenceLine y={80} stroke="#f87171" strokeDasharray="4 4" label={{ value: '80 limit', fill: '#f87171', fontSize: 10, position: 'insideTopRight' }} />
          <Tooltip
            contentStyle={{ background: '#0f1626', border: '1px solid #1f2b44', borderRadius: 6, fontSize: 12 }}
            labelStyle={{ color: '#94a0b8' }}
            formatter={(v) => [`${Math.round(Number(v))} km/h`, 'Speed']}
            labelFormatter={(l) => `${l} min into trip`}
          />
          <Area type="monotone" dataKey="speed" stroke="#3b82f6" strokeWidth={2} fill="url(#speedFill)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
