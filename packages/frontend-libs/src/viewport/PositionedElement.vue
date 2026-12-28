<template>
	<div
		class="PositionedElement__container"
		:style="{ 'z-index': props.layer, transform }"
	>
		<slot />
	</div>
</template>

<style lang="scss">
	.PositionedElement__container {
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

	const props = withDefaults(
		defineProps<{
			layer: number;
			x: number;
			y: number;
			cancelViewportRotation?: boolean;
			cancelViewportZoom?: boolean;
			rotation?: number;
		}>(),
		{
			rotation: 0,
		}
	);

	const transform = computed(() => {
		const rotation =
			props.rotation -
			(props.cancelViewportRotation ? viewport.value.rotation : 0);
		const scale = props.cancelViewportZoom
			? 1 / viewport.value.resolvedZoom
			: 1;
		return `translate(${props.x}px, ${props.y}px) rotate(${rotation}deg) scale(${scale})`;
	});
</script>
