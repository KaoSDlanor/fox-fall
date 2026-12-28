import { expect, test } from 'vitest';
import { ARTILLERY_BY_PLATFORM } from './unit/constants';
import { Vector } from './vector';
import {
	applyWind,
	compensateForWind,
	getWindOffsetPerRootMeter,
	measureWind,
} from './wind';

const vector = (azimuth: number, distance: number) =>
	Vector.fromAngularVector({ azimuth, distance });

const expectSamePosition = (actual: Vector, expected: Vector) => {
	expect(actual.x).toBeCloseTo(expected.x, 6);
	expect(actual.y).toBeCloseTo(expected.y, 6);
};

const azimuths = [0, 45, 90, 180, 270, 359];
const shots = Object.values(ARTILLERY_BY_PLATFORM).flatMap((specs) =>
	[specs.MIN_RANGE, specs.MAX_RANGE].flatMap((distance) =>
		azimuths.flatMap((windAzimuth) =>
			[0, 1, 5].map((tier) => ({
				specs,
				target: vector(70, distance),
				wind: vector(windAzimuth, tier),
			}))
		)
	)
);

test('Wind moves a shot by the full offset at maximum range', () => {
	for (const specs of Object.values(ARTILLERY_BY_PLATFORM)) {
		const firingVector = vector(180, specs.MAX_RANGE);
		const landingVector = applyWind(
			firingVector,
			getWindOffsetPerRootMeter(vector(90, 2), specs)
		);
		expectSamePosition(
			firingVector.getRelativeOffset(landingVector),
			vector(90, 2 * specs.WIND_OFFSET_AT_MAX_RANGE)
		);
	}
});

test('Wind offset grows with the square root of the firing distance', () => {
	const windOffsetPerRootMeter = vector(90, 1);
	const getDrift = (distance: number) => {
		const firingVector = vector(0, distance);
		return firingVector.getRelativeOffset(
			applyWind(firingVector, windOffsetPerRootMeter)
		).distance;
	};
	expect(getDrift(400) / getDrift(100)).toBeCloseTo(2);
});

test('Firing a compensated solution hits the target', () => {
	for (const { specs, target, wind } of shots) {
		const windOffset = getWindOffsetPerRootMeter(wind, specs);
		expectSamePosition(
			applyWind(compensateForWind(target, windOffset), windOffset),
			target
		);
	}
});

test('Wind can be measured from where a shot landed', () => {
	for (const { specs, target, wind } of shots) {
		const firingVector = compensateForWind(
			target,
			getWindOffsetPerRootMeter(wind, specs)
		);
		expectSamePosition(measureWind(firingVector, target, specs), wind);
	}
});

test('Wind cannot be measured from a shot without distance', () => {
	const [specs] = Object.values(ARTILLERY_BY_PLATFORM);
	expect(() => measureWind(Vector.zero(), vector(0, 100), specs)).toThrow();
});

test('A target close to the artillery still has a firing solution', () => {
	for (const distance of [0, 0.5, 5, 20]) {
		for (const azimuth of azimuths) {
			const target = vector(azimuth, distance);
			const strongWind = vector(0, 8);
			expectSamePosition(
				applyWind(compensateForWind(target, strongWind), strongWind),
				target
			);
		}
	}
});
