<template>
	<canvas
		ref="canvasElement"
		class="HexMap__canvas"
		:width="Math.round(width * pixelRatio)"
		:height="Math.round(height * pixelRatio)"
	/>
</template>

<style lang="scss">
	.HexMap__canvas {
		position: absolute;
		left: 0;
		top: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}
</style>

<script setup lang="ts">
	import { useDevicePixelRatio } from '@vueuse/core';
	import { computed, onMounted, shallowRef } from 'vue';
	import type { MapSource } from '@/assets/images/hex-maps';
	import { injectViewport } from '@/viewport/viewport';
	import { useHexMap } from './hex-map';

	const props = defineProps<{
		mapSource?: MapSource;
	}>();

	const canvasElement = shallowRef<HTMLCanvasElement | null>(null);
	const viewport = injectViewport();
	const width = computed(() => viewport.value.viewportSize.x);
	const height = computed(() => viewport.value.viewportSize.y);
	const { pixelRatio } = useDevicePixelRatio();

	const render = () => {
		const context = canvasElement.value?.getContext('2d');
		if (context == null) return;
		context.clearRect(0, 0, context.canvas.width, context.canvas.height);
		drawBackdrop(context);
		drawForeground(context);
	};

	const { drawBackdrop, drawForeground } = useHexMap({
		viewport,
		width,
		height,
		pixelRatio,
		mapSource: computed(() => props.mapSource),
		labelFont: computed(() =>
			canvasElement.value == null
				? 'sans-serif'
				: getComputedStyle(canvasElement.value).fontFamily
		),
		outlineHexes: true,
		onRenderRequired: render,
	});
	onMounted(render);
</script>
