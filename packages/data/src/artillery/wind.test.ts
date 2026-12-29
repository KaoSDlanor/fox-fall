import { describe, expect, test } from 'vitest';
import { ARTILLERY_BY_PLATFORM } from './unit/constants';
import { Vector } from './vector';
import {
	applyWind,
	compensateForWind,
	getWindDrift,
	isWindTooStrong,
	measureWind,
	NO_WIND_DRIFT,
	WindDriftMode,
} from './wind';

const vector = (azimuth: number, distance: number) =>
	Vector.fromAngularVector({ azimuth, distance });

const expectSamePosition = (actual: Vector, expected: Vector) => {
	expect(actual.x).toBeCloseTo(expected.x, 6);
	expect(actual.y).toBeCloseTo(expected.y, 6);
};

const allSpecs = Object.values(ARTILLERY_BY_PLATFORM);
const azimuths = [0, 45, 90, 180, 270, 359];
const shots = allSpecs.flatMap((specs) =>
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

describe.each(Object.values(WindDriftMode))('%s wind drift', (mode) => {
	test('Wind moves a shot by the full offset at maximum range', () => {
		for (const specs of allSpecs) {
			const firingVector = vector(180, specs.MAX_RANGE);
			const landingVector = applyWind(
				firingVector,
				getWindDrift(vector(90, 2), specs, mode)
			);
			expectSamePosition(
				firingVector.getRelativeOffset(landingVector),
				vector(90, 2 * specs.WIND_OFFSET_AT_MAX_RANGE)
			);
		}
	});

	test('Firing a compensated solution hits the target', () => {
		for (const { specs, target, wind } of shots) {
			const windDrift = getWindDrift(wind, specs, mode);
			expectSamePosition(
				applyWind(compensateForWind(target, windDrift), windDrift),
				target
			);
		}
	});

	test('Wind can be measured from where a shot landed', () => {
		for (const { specs, target, wind } of shots) {
			const firingVector = compensateForWind(
				target,
				getWindDrift(wind, specs, mode)
			);
			expectSamePosition(measureWind(firingVector, target, specs, mode), wind);
		}
	});

	test('A target close to the artillery still has a firing solution', () => {
		const windDrift = getWindDrift(vector(0, 5), allSpecs[0], mode);
		for (const distance of [0, 0.5, 5, 20]) {
			for (const azimuth of azimuths) {
				const target = vector(azimuth, distance);
				expectSamePosition(
					applyWind(compensateForWind(target, windDrift), windDrift),
					target
				);
			}
		}
	});
});

test.each([
	[WindDriftMode.Fixed, 1],
	[WindDriftMode.SquareRoot, 2],
	[WindDriftMode.Proportional, 4],
])('%s wind drift is %dx as large at 4x the distance', (mode, expected) => {
	const windDrift = getWindDrift(vector(90, 1), allSpecs[0], mode);
	const getDrift = (distance: number) => {
		const firingVector = vector(0, distance);
		return firingVector.getRelativeOffset(applyWind(firingVector, windDrift))
			.distance;
	};
	expect(getDrift(400) / getDrift(100)).toBeCloseTo(expected);
});

test('Only proportional wind drift can be too strong', () => {
	const [specs] = allSpecs;
	const tier = specs.MAX_RANGE / specs.WIND_OFFSET_AT_MAX_RANGE;
	const isTooStrong = (mode: WindDriftMode, tier: number) =>
		isWindTooStrong(getWindDrift(vector(0, tier), specs, mode));

	expect(isTooStrong(WindDriftMode.Fixed, tier * 2)).toBe(false);
	expect(isTooStrong(WindDriftMode.SquareRoot, tier * 2)).toBe(false);
	expect(isTooStrong(WindDriftMode.Proportional, tier * 0.99)).toBe(false);
	expect(isTooStrong(WindDriftMode.Proportional, tier)).toBe(true);
});

test('A target upwind of a wind that is too strong is out of range', () => {
	const [specs] = allSpecs;
	const windDrift = getWindDrift(
		vector(180, (2 * specs.MAX_RANGE) / specs.WIND_OFFSET_AT_MAX_RANGE),
		specs,
		WindDriftMode.Proportional
	);
	expect(
		compensateForWind(vector(0, specs.MIN_RANGE), windDrift).distance
	).toBeGreaterThan(specs.MAX_RANGE);
});

test('Shots are not moved without wind', () => {
	const target = vector(70, 180);
	expectSamePosition(applyWind(target, NO_WIND_DRIFT), target);
	expectSamePosition(compensateForWind(target, NO_WIND_DRIFT), target);
});

test('Wind cannot be measured from a shot without distance', () => {
	expect(() =>
		measureWind(
			Vector.zero(),
			vector(0, 100),
			allSpecs[0],
			WindDriftMode.SquareRoot
		)
	).toThrow();
});
