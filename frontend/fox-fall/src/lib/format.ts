import type { Vector } from '@packages/data/dist/artillery/vector';

export function formatDistance(distance: number) {
	return `${Number(distance.toFixed(1))} m`;
}

export function formatWind(wind: Vector) {
	return `tier ${wind.distance.toFixed(1)} at ${wind.azimuth.toFixed(0)}°`;
}
