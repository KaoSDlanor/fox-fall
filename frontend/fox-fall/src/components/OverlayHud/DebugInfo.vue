<template>
	<div class="Hud__debug-info">
		<div>
			cursor: x{{ Math.round(resolvedCursor.x) }}m y{{
				Math.round(resolvedCursor.y)
			}}m
		</div>
		<div>
			position: x{{ Math.round(position.x) }}m y{{ Math.round(position.y) }}m
		</div>
		<div>
			rotation:
			{{ wrapDegrees(artillery.viewport.value.rotation).toFixed(1) }}°
		</div>
		<div>zoom: {{ Math.round(artillery.viewport.value.zoom * 100) }}%</div>
	</div>
</template>

<style lang="scss">
	.Hud__debug-info {
		position: fixed;
		top: 1.4em;
		left: 1.4em;

		font-size: 0.7em;
		user-select: none;
		filter: url(#outline-black);
	}
</style>

<script setup lang="ts">
	import { computed } from 'vue';
	import { wrapDegrees } from '@packages/data/dist/artillery/angle';
	import { artillery } from '@/lib/globals';

	// This is a separate component because it re-renders on every mouse move
	const resolvedCursor = computed(() => {
		return artillery.viewport.value.toWorldPosition(artillery.cursor.value);
	});

	const position = computed(() =>
		artillery.viewport.value
			.toWorldOffset(artillery.viewport.value.position)
			.scale(-1)
	);
</script>
