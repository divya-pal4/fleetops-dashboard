import L from 'leaflet'
import type { VehicleStatus } from '../../types/database'
import { statusIconSvg } from '../../utils/statusIcon'

// Leaflet's default marker images don't survive bundling, and we want
// status markers anyway, so every marker is a small HTML divIcon. The glyph
// (shape + colour) comes from statusIconSvg, shared with the legend and badges.
const cache = new Map<string, L.DivIcon>()

const SIZE = 30
const SELECTED_SIZE = 42

export function vehicleIcon(status: VehicleStatus, selected: boolean): L.DivIcon {
  const key = `${status}:${selected}`
  const hit = cache.get(key)
  if (hit) return hit
  const size = selected ? SELECTED_SIZE : SIZE
  const icon = L.divIcon({
    className: 'vehicle-marker',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    // Selected: the glyph sits in a solid light ring so it stands out from the rest.
    html: selected
      ? `<div class="vm-selected">${statusIconSvg(status, 28)}</div>`
      : statusIconSvg(status, SIZE),
  })
  cache.set(key, icon)
  return icon
}

export function clusterIcon(count: number): L.DivIcon {
  return L.divIcon({
    className: 'vehicle-marker',
    iconSize: [38, 38],
    html: `<div class="vm-cluster">${count}</div>`,
  })
}

function pin(label: string, fill: string, hollow = false): L.DivIcon {
  return L.divIcon({
    className: 'vehicle-marker',
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    html: `<div style="width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:600 11px Inter,sans-serif;color:${hollow ? fill : '#0a0f1a'};background:${hollow ? '#0a0f1a' : fill};border:2px solid ${fill};box-shadow:0 0 0 2px rgba(10,15,26,.85)">${label}</div>`,
  })
}

export const tripStartIcon = pin('A', '#34d399')
export const tripEndIcon = pin('B', '#f87171')
// For trips still in progress the end marker is the planned destination.
export const tripDestinationIcon = pin('B', '#f87171', true)
