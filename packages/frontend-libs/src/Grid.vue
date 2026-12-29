<template>
	<svg
		class="Grid__container"
		:style="{
			width: `${gridSize * viewport.resolvedZoom}px`,
			height: `${gridSize * viewport.resolvedZoom}px`,
			transform,
			'z-index': props.layer,
		}"
		version="1.1"
		xmlns="http://www.w3.org/2000/svg"
		xmlns:xlink="http://www.w3.org/1999/xlink"
		:viewBox="`0 0 ${gridSize} ${gridSize}`"
		xml:space="preserve"
		:stroke-width="
			props.gridLineWidth / viewport.resolvedZoom
		"
		:stroke-dasharray="strokeDasharray"
	>
		<g class="Grid__vertical__container">
			<line
				v-for="x in cellCount * 3 + 1"
				:key="x"
				:x1="(x - 1) * SUBCELL_SIZE"
				:x2="(x - 1) * SUBCELL_SIZE"
				y1="0"
				:y2="gridSize"
				:stroke="(x - 1) % 3 === 0 ? props.cellLineColor : 'hsla(0deg, 0%, 50%, 80%)'"
			/>
		</g>
		<g class="Grid__horizontal__container">
			<line
				v-for="y in cellCount * 3 + 1"
				:key="y"
				x1="0"
				:x2="gridSize"
				:y1="(y - 1) * SUBCELL_SIZE"
				:y2="(y - 1) * SUBCELL_SIZE"
				:stroke="(y - 1) % 3 === 0 ? props.cellLineColor : 'hsla(0deg, 0%, 50%, 80%)'"
			/>
		</g>
	</svg>
</template>

<style lang="scss">
	.Grid__container {
		position: absolute;
		left: 0;
		top: 0;

		overflow: visible;
		pointer-events: none;

		transform-origin: 0 0;
	}
</style>

<script lang="ts">
	const CELL_SIZE = 125;
	const SUBCELL_SIZE = CELL_SIZE / 3;
</script>

<script setup lang="ts">
	import { computed } from 'vue';
	import { Vector } from '@packages/data/dist/artillery/vector';
	import { injectViewport } from './viewport/viewport';

	const props = withDefaults(defineProps<{
		layer: number;
		gridLineWidth: number;
		gridDashLength: number;
		gridDashGap: number;
		cellLineColor?: string;
	}>(), {
		layer: 0,
		gridLineWidth: 1,
		gridDashLength: 10,
		gridDashGap: 0,
		cellLineColor: '#000000',
	});

	const viewport = injectViewport();

	const cellCount = computed(() => {
		const hypot = Math.sqrt(
			viewport.value.viewportSize.x ** 2 +
				viewport.value.viewportSize.y ** 2
		);
		let minCells =
			Math.ceil(hypot / (viewport.value.resolvedZoom * CELL_SIZE)) +
			2;
		if (minCells % 2 === 0) minCells += 1;
		return minCells;
	});

	const gridSize = computed(() => cellCount.value * CELL_SIZE);

	const strokeDasharray = computed(() => {
		// If the gap between dashes is zero then just draw a line (undefined). A dash pattern without gaps looks solid but every dash is still rendered individually, which would be very slow
		if (props.gridDashGap <= 0) return undefined;
		return `${props.gridDashLength / viewport.value.resolvedZoom} ${props.gridDashGap / viewport.value.resolvedZoom}`;
	});

	const screenPosition = computed(() => {
		return viewport.value.toScreenPosition(
			Vector.fromCartesianVector({
				x: -gridSize.value / 2,
				y: -gridSize.value / 2,
			})
		);
	});

	const screenOffset = computed(() => {
		const position = computed(() =>
			viewport.value
				.toWorldOffset(viewport.value.position)
				.scale(-1)
		);
		const CELL_VIEWPORT_SIZE = CELL_SIZE;

		return viewport.value.toScreenOffset(
			Vector.fromCartesianVector({
				x:
					Math.floor(position.value.x / CELL_VIEWPORT_SIZE) *
					CELL_VIEWPORT_SIZE,
				y:
					Math.floor(position.value.y / CELL_VIEWPORT_SIZE) *
					CELL_VIEWPORT_SIZE,
			})
		);
	});

	const transform = computed(() => {
		const x = screenPosition.value.x + screenOffset.value.x;
		const y = screenPosition.value.y + screenOffset.value.y;
		return `translate(calc(${x}px + 50vw), calc(${y}px + 50vh)) rotate(${viewport.value.rotation}deg)`;
	});
</script>
