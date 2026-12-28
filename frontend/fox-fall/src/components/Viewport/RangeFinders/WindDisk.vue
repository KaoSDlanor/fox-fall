<template>
	<path
		:d="path"
		:transform="`scale(${props.scale})`"
		fill-rule="evenodd"
		vector-effect="non-scaling-stroke"
	/>
</template>

<script setup lang="ts">
	import { computed } from 'vue';
	import { Vector } from '@packages/data/dist/artillery/vector';
	import { applyWind } from '@packages/data/dist/artillery/wind';

	const POINTS_PER_RING = 36;

	const props = defineProps<{
		firingVector: Vector;
		windOffsetPerRootMeter: Vector;
		outerRadius: number;
		innerRadius: number;
		scale: number;
	}>();

	const center = computed(() =>
		applyWind(props.firingVector, props.windOffsetPerRootMeter)
	);

	const getSmoothPath = (points: Vector[]) => {
		const pointAt = (index: number) =>
			points[(index + points.length) % points.length];

		const curves = points.map((point, index) => {
			const previous = pointAt(index - 1);
			const next = pointAt(index + 1);
			const afterNext = pointAt(index + 2);
			return [
				'C',
				point.x + (next.x - previous.x) / 6,
				point.y + (next.y - previous.y) / 6,
				next.x - (afterNext.x - point.x) / 6,
				next.y - (afterNext.y - point.y) / 6,
				next.x,
				next.y,
			].join(' ');
		});
		return `M ${points[0].x} ${points[0].y} ${curves.join(' ')} Z`;
	};

	const getRing = (radius: number) =>
		getSmoothPath(
			Array.from({ length: POINTS_PER_RING }, (_, index) => {
				const firingOffset = Vector.fromAngularVector({
					azimuth: (index * 360) / POINTS_PER_RING,
					distance: radius,
				});
				return center.value.getRelativeOffset(
					applyWind(
						props.firingVector.addVector(firingOffset),
						props.windOffsetPerRootMeter
					)
				);
			})
		);

	const path = computed(() =>
		[props.outerRadius, props.innerRadius]
			.filter((radius) => radius > 0)
			.map(getRing)
			.join(' ')
	);
</script>
