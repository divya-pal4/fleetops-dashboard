import L from 'leaflet'
import 'leaflet.markercluster'
import 'leaflet.markercluster/dist/MarkerCluster.css'
import { useEffect, useMemo, useRef } from 'react'
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from 'react-leaflet'
import type { RoutePoint, Trip, Vehicle } from '../../types/database'
import { hasPosition, type VehicleWithPosition } from '../../utils/geo'
import { MapLegend } from './MapLegend'
import { clusterIcon, tripDestinationIcon, tripEndIcon, tripStartIcon, vehicleIcon } from './markerIcons'

const DELHI_NCR: L.LatLngTuple = [28.62, 77.32]

interface Props {
  vehicles: Vehicle[]
  selectedVehicleId: string | null
  onSelectVehicle?: (id: string) => void
  /** Selected trip and its persisted route points. */
  trip?: Trip | null
  route?: RoutePoint[]
  className?: string
  /** Width in px of an overlay panel on the right, so the camera frames around it. */
  rightInset?: number
}

// Moves the camera when the selection changes. Priority: trip route > vehicle > nothing.
function CameraController({
  vehicle,
  tripId,
  fitPoints,
  rightInset,
}: {
  vehicle: VehicleWithPosition | undefined
  tripId: string | null
  /** Everything that must be visible for the selected trip (route + endpoints). */
  fitPoints: L.LatLngTuple[]
  /** Pixels on the right covered by an overlay panel. */
  rightInset: number
}) {
  const map = useMap()
  const routeReady = fitPoints.length > 1

  useEffect(() => {
    if (tripId && routeReady) {
      map.flyToBounds(L.latLngBounds(fitPoints), {
        paddingTopLeft: [48, 48],
        paddingBottomRight: [48 + rightInset, 48],
        duration: 0.8,
        maxZoom: 15,
      })
    } else if (vehicle && !tripId) {
      // Shift the target so the marker lands in the visible area left of the panel.
      const zoom = Math.max(map.getZoom(), 13)
      const target = map.unproject(map.project([vehicle.latitude, vehicle.longitude], zoom).add([rightInset / 2, 0]), zoom)
      map.flyTo(target, zoom, { duration: 0.8 })
    }
    // Intentionally keyed on identity of the selection, not on polled data.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, tripId, routeReady, vehicle?.id])

  return null
}

// Unselected vehicles are grouped into clusters when they overlap. The selected
// vehicle is rendered outside the cluster (see FleetMap) so it is always visible.
function ClusterLayer({ vehicles, onSelectVehicle }: { vehicles: VehicleWithPosition[]; onSelectVehicle?: (id: string) => void }) {
  const map = useMap()
  const onSelectRef = useRef(onSelectVehicle)
  useEffect(() => {
    onSelectRef.current = onSelectVehicle
  })

  useEffect(() => {
    const group = L.markerClusterGroup({
      showCoverageOnHover: false,
      maxClusterRadius: 40,
      iconCreateFunction: (c) => clusterIcon(c.getChildCount()),
    })
    for (const v of vehicles) {
      const marker = L.marker([v.latitude, v.longitude], { icon: vehicleIcon(v.status, false) })
      marker.bindTooltip(v.registration_number, { className: 'fleet-tooltip', direction: 'top', offset: [0, -10] })
      marker.on('click', () => onSelectRef.current?.(v.id))
      group.addLayer(marker)
    }
    map.addLayer(group)
    return () => {
      map.removeLayer(group)
    }
  }, [map, vehicles])

  return null
}

export function FleetMap({ vehicles, selectedVehicleId, onSelectVehicle, trip, route = [], className = '', rightInset = 0 }: Props) {
  const positioned = useMemo(() => vehicles.filter(hasPosition), [vehicles])
  const unselected = useMemo(() => positioned.filter((v) => v.id !== selectedVehicleId), [positioned, selectedVehicleId])
  const selected = positioned.find((v) => v.id === selectedVehicleId)
  const routeLatLngs: L.LatLngTuple[] = route.map((p) => [p.latitude, p.longitude])
  // Include both endpoints so the destination of an in-progress trip is framed too.
  const fitPoints: L.LatLngTuple[] = trip && routeLatLngs.length > 1
    ? [...routeLatLngs, [trip.start_lat, trip.start_lng], [trip.end_lat, trip.end_lng]]
    : []
  const initialBounds =
    positioned.length > 0 ? L.latLngBounds(positioned.map((v) => [v.latitude, v.longitude] as L.LatLngTuple)) : undefined

  return (
    <MapContainer
      className={`map-dark z-0 h-full w-full ${className}`}
      center={DELHI_NCR}
      zoom={10}
      bounds={initialBounds}
      boundsOptions={{ padding: [40, 40] }}
      scrollWheelZoom
    >
      <TileLayer
        attribution="Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ"
        url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"
        maxZoom={16}
      />

      {trip && routeLatLngs.length > 1 && (
        <>
          {/* casing + line so the route stays legible over busy tiles */}
          <Polyline positions={routeLatLngs} pathOptions={{ color: '#0a0f1a', weight: 8, opacity: 0.7 }} />
          <Polyline positions={routeLatLngs} pathOptions={{ color: '#3b82f6', weight: 4, opacity: 0.95 }} />
          <Marker position={[trip.start_lat, trip.start_lng]} icon={tripStartIcon} zIndexOffset={500}>
            <Tooltip className="fleet-tooltip" direction="top" offset={[0, -10]}>
              Start · {trip.start_location}
            </Tooltip>
          </Marker>
          <Marker
            position={[trip.end_lat, trip.end_lng]}
            icon={trip.status === 'in_progress' ? tripDestinationIcon : tripEndIcon}
            zIndexOffset={500}
          >
            <Tooltip className="fleet-tooltip" direction="top" offset={[0, -10]}>
              {trip.status === 'in_progress' ? 'Destination' : 'End'} · {trip.end_location}
            </Tooltip>
          </Marker>
        </>
      )}

      <ClusterLayer vehicles={unselected} onSelectVehicle={onSelectVehicle} />

      {selected && (
        <Marker
          position={[selected.latitude, selected.longitude]}
          icon={vehicleIcon(selected.status, true)}
          zIndexOffset={1000}
          eventHandlers={{ click: () => onSelectVehicle?.(selected.id) }}
        >
          <Tooltip className="fleet-tooltip" direction="top" offset={[0, -14]}>
            {selected.registration_number}
          </Tooltip>
        </Marker>
      )}

      <CameraController vehicle={selected} tripId={trip?.id ?? null} fitPoints={fitPoints} rightInset={rightInset} />
      <MapLegend />
    </MapContainer>
  )
}
