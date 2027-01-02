import type { Vector } from '@packages/data/dist/artillery/vector';

export function formatDistance(distance: number) {
	return `${Number(distance.toFixed(1))} m`;
}

export function formatAzimuth(azimuth: number) {
	return `${azimuth.toFixed(1)}°`;
}

export function formatWind(wind: Vector) {
	return `tier ${wind.distance.toFixed(1)} at ${wind.azimuth.toFixed(0)}°`;
}
