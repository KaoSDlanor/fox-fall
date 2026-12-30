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
	import type { Shard, WarMapData } from '@packages/foxhole-api';
	import { useDevicePixelRatio } from '@vueuse/core';
	import { computed, onMounted, ref, shallowRef } from 'vue';
	import type { MapSource } from '@/assets/images/hex-maps';
	import { injectViewport } from '@/viewport/viewport';
	import { useHexMap } from './hex-map';
	import { getWarMapDataStatus, useWarMapData } from './war-map-data';

	const props = defineProps<{
		mapSource?: MapSource;
		shard?: Shard;
		showIcons?: boolean;
		showZones?: boolean;
		showPlaceNames?: boolean;
		pauseUpdates?: boolean;
	}>();

	const DYNAMIC_DATA_POLL_INTERVAL = 60_000;
	const STATIC_DATA_POLL_INTERVAL = 60 * 60_000;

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

	const dynamicMapData = ref<Record<string, WarMapData>>({});
	const staticMapData = ref<Record<string, WarMapData>>({});
	const showPlaceNames = computed(() => props.showPlaceNames);
	const {
		drawBackdrop,
		drawForeground,
		hexesUsingDynamicData,
		hexesUsingStaticData,
	} = useHexMap({
		viewport,
		width,
		height,
		pixelRatio,
		mapSource: computed(() => props.mapSource),
		mapData: { dynamicMapData, staticMapData },
		filters: {
			mapIcon: computed(() => props.showIcons),
			mapZone: computed(() => props.showZones),
			regionLabel: showPlaceNames,
			minorLabel: showPlaceNames,
		},
		labelFont: computed(() =>
			canvasElement.value == null
				? 'sans-serif'
				: getComputedStyle(canvasElement.value).fontFamily
		),
		outlineHexes: true,
		onRenderRequired: render,
	});
	onMounted(render);

	const shard = computed(() => props.shard);
	const dynamicData = useWarMapData({
		shard,
		hexes: computed(() =>
			props.pauseUpdates ? [] : hexesUsingDynamicData.value
		),
		isDynamic: true,
		pollInterval: DYNAMIC_DATA_POLL_INTERVAL,
		mapData: dynamicMapData,
	});
	const staticData = useWarMapData({
		shard,
		hexes: computed(() =>
			props.pauseUpdates ? [] : hexesUsingStaticData.value
		),
		isDynamic: false,
		pollInterval: STATIC_DATA_POLL_INTERVAL,
		mapData: staticMapData,
	});

	const dataSources = [dynamicData, staticData];
	const dataStatus = computed(() => getWarMapDataStatus(dataSources));
	const refreshData = () => {
		for (const { poll } of dataSources) poll();
	};
	defineExpose({ dataStatus, refreshData });
</script>
