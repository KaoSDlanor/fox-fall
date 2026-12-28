<template>
	<div
		class="Viewport__container"
		:style="{ transform }"
	>
		<slot />
	</div>
</template>

<style lang="scss">
	.Viewport__container {
		position: absolute;
		left: 0;
		top: 0;
		width: 0;
		height: 0;

		overflow: visible;

		transform-origin: 50% 50%;
	}
</style>

<script setup lang="ts">
	import { computed } from 'vue';
	import { injectViewport } from './viewport';

	const viewport = injectViewport();

	const transform = computed(() => {
		const { position, rotation, resolvedZoom } = viewport.value;
		return `translate(calc(${position.x}px + 50vw), calc(${position.y}px + 50vh)) rotate(${rotation}deg) scale(${resolvedZoom})`;
	});
</script>
