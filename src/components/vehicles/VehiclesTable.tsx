import { MapPin } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import type { Vehicle } from '../../types/database'
import { formatCoords, formatRelative } from '../../utils/format'
import { StatusBadge } from '../ui/Badges'
import { EnergyBar } from '../ui/EnergyBar'

export function VehiclesTable({ vehicles }: { vehicles: Vehicle[] }) {
  const navigate = useNavigate()
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[820px]">
        <thead className="border-b">
          <tr>
            <th className="th">Registration</th>
            <th className="th">Type</th>
            <th className="th">Driver</th>
            <th className="th">Status</th>
            <th className="th">Fuel / battery</th>
            <th className="th">Last seen</th>
            <th className="th">Location</th>
            <th className="th" />
          </tr>
        </thead>
        <tbody className="divide-y">
          {vehicles.map((v) => (
            <tr
              key={v.id}
              onClick={() => navigate(`/vehicles/${v.id}`)}
              className="cursor-pointer transition-colors hover:bg-raised"
            >
              <td className="td">
                <Link
                  to={`/vehicles/${v.id}`}
                  onClick={(e) => e.stopPropagation()}
                  className="font-mono text-xs font-semibold hover:text-accent-hover"
                >
                  {v.registration_number}
                </Link>
                <div className="text-xs text-subtle">{v.make_model}</div>
              </td>
              <td className="td text-muted">{v.vehicle_type}</td>
              <td className="td">{v.driver?.full_name ?? <span className="text-subtle">Unassigned</span>}</td>
              <td className="td">
                <StatusBadge status={v.status} />
              </td>
              <td className="td">
                <EnergyBar level={v.energy_level} type={v.energy_type} />
              </td>
              <td className="td whitespace-nowrap text-muted">{formatRelative(v.last_seen_at)}</td>
              <td className="td font-mono text-xs text-muted">{formatCoords(v.latitude, v.longitude)}</td>
              <td className="td text-right">
                <Link
                  to={`/?vehicle=${v.id}`}
                  onClick={(e) => e.stopPropagation()}
                  className="btn-ghost h-7 px-2 text-xs"
                  title="Show on fleet map"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  Map
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
