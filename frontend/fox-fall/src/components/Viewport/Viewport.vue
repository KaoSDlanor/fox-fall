<template>
	<HexMap
		v-if="settings.backdropMode === BackdropMode.Map"
		:ref="(el) => (hexMap = el as InstanceType<typeof HexMap> | null)"
		:map-source="settings.mapSource"
		:shard="settings.shard"
		:show-icons="settings.showMapIcons"
		:show-zones="settings.showTerritories"
		:show-place-names="settings.showPlaceNames"
		:pause-updates="!artillery.overlayOpen.value"
	/>

	<Viewport>
		<RangeFinders />

		<Units />

		<FiringArcs />

		<slot />
	</Viewport>
</template>

<script setup lang="ts">
	import Viewport from '@packages/frontend-libs/dist/viewport/Viewport.vue';
	import HexMap from '@packages/frontend-libs/dist/HexMap/HexMap.vue';
	import { provideViewport } from '@packages/frontend-libs/dist/viewport/viewport';
	import RangeFinders from '@/components/Viewport/RangeFinders/RangeFinders.vue';
	import Units from '@/components/Viewport/Units/Units.vue';
	import FiringArcs from '@/components/Viewport/FiringArcs/FiringArcs.vue';
	import { artillery, hexMap } from '@/lib/globals';
	import { settings } from '@/lib/settings';
	import { BackdropMode } from '@/lib/settings';

	provideViewport(artillery.viewport);
</script>