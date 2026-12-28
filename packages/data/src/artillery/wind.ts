import type { ArtillerySpecs } from './unit/constants';
import type { Vector } from './vector';

export function getWindOffsetPerRootMeter(
	wind: Vector,
	specs: ArtillerySpecs
): Vector {
	return wind.scale(
		specs.WIND_OFFSET_AT_MAX_RANGE / Math.sqrt(specs.MAX_RANGE)
	);
}

export function applyWind(
	firingVector: Vector,
	windOffsetPerRootMeter: Vector
): Vector {
	return firingVector.addVector(
		windOffsetPerRootMeter.scale(Math.sqrt(firingVector.distance))
	);
}

export function compensateForWind(
	targetVector: Vector,
	windOffsetPerRootMeter: Vector
): Vector {
	const getRequiredDistance = (firingDistance: number) =>
		Math.hypot(
			targetVector.x - windOffsetPerRootMeter.x * Math.sqrt(firingDistance),
			targetVector.y - windOffsetPerRootMeter.y * Math.sqrt(firingDistance)
		);

	// The firing distance depends on the wind offset, which depends on the firing distance
	let tooShort = 0;
	let farEnough =
		2 * targetVector.distance + windOffsetPerRootMeter.distance ** 2;
	for (let i = 0; i < 50; i++) {
		const middle = (tooShort + farEnough) / 2;
		if (getRequiredDistance(middle) > middle) tooShort = middle;
		else farEnough = middle;
	}

	return targetVector.addVector(
		windOffsetPerRootMeter.scale(-Math.sqrt(farEnough))
	);
}

export function measureWind(
	firingVector: Vector,
	landingVector: Vector,
	specs: ArtillerySpecs
): Vector {
	if (firingVector.distance === 0) {
		throw new Error('The target is on top of the artillery');
	}
	const windOffsetAtMaxRange = firingVector
		.getRelativeOffset(landingVector)
		.scale(Math.sqrt(specs.MAX_RANGE / firingVector.distance));

	return windOffsetAtMaxRange.scale(1 / specs.WIND_OFFSET_AT_MAX_RANGE);
}
