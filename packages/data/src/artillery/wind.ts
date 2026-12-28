import type { ArtillerySpecs } from './unit/constants';
import { Vector } from './vector';

export enum WindDriftMode {
	Fixed = 'fixed',
	SquareRoot = 'square-root',
	Proportional = 'proportional',
}

export type WindDrift = {
	mode: WindDriftMode;
	maxRange: number;
	offsetAtMaxRange: Vector;
};

export const NO_WIND_DRIFT: WindDrift = {
	mode: WindDriftMode.Fixed,
	maxRange: 1,
	offsetAtMaxRange: Vector.zero(),
};

const DISTANCE_EXPONENT: { [mode in WindDriftMode]: number } = {
	[WindDriftMode.Fixed]: 0,
	[WindDriftMode.SquareRoot]: 0.5,
	[WindDriftMode.Proportional]: 1,
};

const UNREACHABLE_DISTANCE = 100_000;

function getShareOfMaxDrift(
	mode: WindDriftMode,
	maxRange: number,
	firingDistance: number
): number {
	return (firingDistance / maxRange) ** DISTANCE_EXPONENT[mode];
}

export function getWindDrift(
	wind: Vector,
	specs: ArtillerySpecs,
	mode: WindDriftMode
): WindDrift {
	return {
		mode,
		maxRange: specs.MAX_RANGE,
		offsetAtMaxRange: wind.scale(specs.WIND_OFFSET_AT_MAX_RANGE),
	};
}

export function isWindTooStrong({
	mode,
	maxRange,
	offsetAtMaxRange,
}: WindDrift): boolean {
	return (
		mode === WindDriftMode.Proportional && offsetAtMaxRange.distance >= maxRange
	);
}

export function applyWind(
	firingVector: Vector,
	{ mode, maxRange, offsetAtMaxRange }: WindDrift
): Vector {
	return firingVector.addVector(
		offsetAtMaxRange.scale(
			getShareOfMaxDrift(mode, maxRange, firingVector.distance)
		)
	);
}

export function compensateForWind(
	targetVector: Vector,
	{ mode, maxRange, offsetAtMaxRange }: WindDrift
): Vector {
	const getRequiredDistance = (firingDistance: number) => {
		const share = getShareOfMaxDrift(mode, maxRange, firingDistance);
		return Math.hypot(
			targetVector.x - offsetAtMaxRange.x * share,
			targetVector.y - offsetAtMaxRange.y * share
		);
	};

	// The firing distance depends on the wind offset, which depends on the firing distance
	let tooShort = 0;
	let farEnough = UNREACHABLE_DISTANCE;
	for (let i = 0; i < 50; i++) {
		const middle = (tooShort + farEnough) / 2;
		if (getRequiredDistance(middle) > middle) tooShort = middle;
		else farEnough = middle;
	}

	return targetVector.addVector(
		offsetAtMaxRange.scale(-getShareOfMaxDrift(mode, maxRange, farEnough))
	);
}

export function measureWind(
	firingVector: Vector,
	landingVector: Vector,
	specs: ArtillerySpecs,
	mode: WindDriftMode
): Vector {
	const share = getShareOfMaxDrift(
		mode,
		specs.MAX_RANGE,
		firingVector.distance
	);
	if (share === 0) {
		throw new Error('The target is on top of the artillery');
	}

	return firingVector
		.getRelativeOffset(landingVector)
		.scale(1 / (share * specs.WIND_OFFSET_AT_MAX_RANGE));
}
