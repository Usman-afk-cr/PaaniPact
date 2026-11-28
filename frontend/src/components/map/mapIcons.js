import L from 'leaflet';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Droplets } from 'lucide-react';

/**
 * Leaflet markers are plain HTML, not React components. The Lucide droplet icon is rendered
 * to an SVG string once and placed inside an L.divIcon. Colours are CSS variables, so markers
 * follow the light/dark theme.
 */

const STATUS_COLORS = {
  Available: 'var(--color-primary)',
  Unavailable: 'var(--color-danger)',
  'Under maintenance': 'var(--color-yellow)',
};
export const statusColor = (status) => STATUS_COLORS[status] ?? 'var(--color-text-muted)';

const svgCache = new Map();
function dropletSvg(size) {
  if (!svgCache.has(size)) svgCache.set(size, renderToStaticMarkup(createElement(Droplets, { size, color: 'currentColor', strokeWidth: 2.2 })));
  return svgCache.get(size);
}

/** Pin-shaped marker for a tubewell, coloured by status. */
export function tubewellIcon(status, { selected = false } = {}) {
  const classes = ['map-pin', selected && 'map-pin--selected', status !== 'Available' && 'map-pin--unavailable'].filter(Boolean).join(' ');
  const size = selected ? 44 : 36;
  return L.divIcon({
    className: 'map-pin-wrap',
    html: `<div class="${classes}" style="--pin-color: ${statusColor(status)}"><span class="map-pin__icon">${dropletSvg(selected ? 19 : 16)}</span></div>`,
    iconSize: [size, size + 8],
    iconAnchor: [size / 2, size + 8],
    tooltipAnchor: [0, -(size + 6)],
  });
}

/** Cluster bubble (green when any tubewell inside is available). */
export function clusterIcon(cluster) {
  const markers = cluster.getAllChildMarkers();
  const anyAvailable = markers.some((m) => m.options.status === 'Available');
  const count = cluster.getChildCount();
  const size = count < 5 ? 40 : count < 15 ? 48 : 56;
  return L.divIcon({
    className: 'map-cluster-wrap',
    html: `<div class="map-cluster" style="--pin-color: ${anyAvailable ? 'var(--color-primary)' : 'var(--color-text-muted)'}; width:${size}px; height:${size}px"><span>${count}</span></div>`,
    iconSize: [size, size],
  });
}

/** Pulsing dot for the farmer's own location. */
export function userLocationIcon(source) {
  return L.divIcon({
    className: 'map-user-wrap',
    html: `<div class="map-user ${source === 'gps' ? 'map-user--gps' : ''}"><span class="map-user__pulse"></span><span class="map-user__dot"></span></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
}

/** Escapes text before inserting it into tooltip HTML. */
export const escapeHtml = (text = '') =>
  String(text).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
