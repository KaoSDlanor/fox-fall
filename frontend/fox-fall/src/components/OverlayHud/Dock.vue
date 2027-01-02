<template>
	<PrimeDock :model="items" @pointerdown.stop>
		<template #item="{ item }">
			<PrimeButton
				v-if="isItem(item)"
				:key="item.key"
				class="Dock__button"
				:variant="item.filled ? undefined : 'text'"
				:severity="item.severity"
				:disabled="item.disabled"
				@click.stop="
					() =>
						artillery.sharedState.produceUpdate(() =>
							withHandling(() => item.command())
						)
				"
				@pointerenter="(event) => (tooltip = { itemKey: item.key, event })"
				@pointerleave="tooltip = null"
			>
				<i v-for="icon in item.icons" :class="icon" />
				<Component
					v-for="iconComponent in item.iconComponents"
					:is="iconComponent"
				/>
				<MapDataCountdown v-if="item.key === mapDataItem.key" />
			</PrimeButton>
		</template>
	</PrimeDock>

	<PrimePopover
		ref="primePopover"
		:dismissable="false"
		append-to=".App__container"
	>
		{{ tooltipLabel }}
	</PrimePopover>

	<Settings
		v-if="interfaceVisibility.settings"
		:visible="true"
		@update:visible="interfaceVisibility.settings = $event"
	/>

	<SyncSettings
		v-if="interfaceVisibility.syncSettings"
		:visible="true"
		@update:visible="interfaceVisibility.syncSettings = $event"
	/>
</template>

<style lang="scss">
	@use '@packages/frontend-libs/src/styles/constants' as constants;
	@use '@packages/frontend-libs/src/styles/mixins/surface' as surface;

	$corner_cut: 0.7rem;

	.p-dock {
		.p-dock-list-container {
			@include surface.cut-corners($corner_cut $corner_cut 0 0);
			box-shadow: constants.$floating_shadow;
		}

		.p-dock-item:first-child .Dock__button {
			@include surface.cut-corners($corner_cut 0 0 0);
		}

		.p-dock-item:last-child .Dock__button {
			@include surface.cut-corners(0 $corner_cut 0 0);
		}
	}

	.Dock__button {
		width: 2.3rem;
		height: 2.3rem;
		--p-button-padding-x: 0;
		--p-button-padding-y: 0;

		&.p-button-text.p-button-secondary {
			color: var(--color-primary);
		}

		.icon {
			width: 1.1em;
			height: 1.1em;
		}

		> :not(:first-child, .MapDataCountdown__bar) {
			position: absolute;
			top: 50%;
			left: 50%;
			transform: translate(-50%, -50%);
		}
	}
</style>

<script setup lang="ts">
	import { withHandling } from '@packages/frontend-libs/dist/error';
	import GridIcon from '@packages/frontend-libs/dist/icons/GridIcon.vue';
	import MapDataCountdown from '@/components/OverlayHud/MapDataCountdown.vue';
	import Settings from '@/components/OverlayHud/Settings.vue';
	import SyncSettings from '@/components/OverlayHud/SyncSettings.vue';
	import {
		artillery,
		hexMap,
		interfaceVisibility,
		serverConnection,
		syncedRoom,
	} from '@/lib/globals';
	import { BackdropMode, isTransparent, settings } from '@/lib/settings';
	import { ServerConnectionState } from '@/mixins/server-connection';
	import { refAutoReset } from '@vueuse/core';
	import PrimeButton from 'primevue/button';
	import PrimeDock from 'primevue/dock';
	import PrimePopover from 'primevue/popover';
	import { computed, shallowRef, watch } from 'vue';

	const primePopover = shallowRef<InstanceType<typeof PrimePopover> | null>(
		null
	);
	const tooltip = shallowRef<{ itemKey: string; event: MouseEvent } | null>(
		null
	);
	const tooltipLabel = computed(
		() => items.value.find(({ key }) => key === tooltip.value?.itemKey)?.label
	);
	watch(
		() => tooltip.value,
		() => {
			primePopover.value?.hide();
			if (tooltip.value) {
				primePopover.value?.show(tooltip.value.event);
			}
		}
	);

	// watch(artillery.overlayOpen, (value) => {
	// 	if (!value) {
	// 		interfaceVisibility.value.settings = false;
	// 		interfaceVisibility.value.syncSettings = false;
	// 		interfaceVisibility.value.windSettings = false;
	// 	}
	// });

	const showHelp = async () => {
		const version = await window.electronApi?.getRunningVersion();
		alert(
			[
				...(version ? [`Version: ${version}`, ''] : []),
				'GETTING STARTED',
				'1. With the in-game map open, choose "Grid" at the top of the screen and click "Calibrate grid" in the bottom bar. Drag from one corner of a grid square on the map to the opposite corner.',
				`2. Right click your gun's position and choose Artillery, then its shell and model.`,
				'3. Right click what you want to hit and choose Target.',
				'4. In the Wind panel, enter your best estimate of the wind: the direction it is blowing towards, and its strength as the Tier.',
				'5. Aim your gun using the rounded distance and azimuth in the bottom right.',
				'If you have several guns or targets, choose the ones you want to use in the "Firing solution" panel, or click them on the map.',
				'',
				'CORRECTING YOUR WIND ESTIMATE',
				'Fire a shot, then right click where it landed. Choose LandingZone and, if asked, the target you were firing at. Click "Update wind" in its panel to correct the wind, then aim again.',
				'',
				'USING BINOCULARS',
				`Right click where you are standing and choose Spotter, then Binoculars. In your target's panel, set "Sighted from" to that spotter, then enter the distance and azimuth you see.`,
				'',
				'MOUSE',
				'Drag the map: move the view',
				'Scroll: zoom (hold Ctrl for faster, Shift for slower)',
				'Right click the map: add a unit',
				'Click a unit: open its panel',
				'Drag a unit: move it (hold Ctrl to keep the units sighted from it in place, right click to cancel)',
				'Buttons in the top right: lock panning, lock zooming, fit all units on screen',
				'',
				'KEYBOARD (click the map first)',
				'Arrow keys: move the view (hold Shift to move one grid square)',
				'Ctrl + Z / Ctrl + Y: undo / redo',
			].join('\n')
		);
	};

	type Item = {
		key: string;
		label: string;
		icons?: string[];
		iconComponents?: any[];
		severity?: string;
		filled?: boolean;
		disabled?: boolean;
		command: () => void;
	};
	const isItem = (_item: any): _item is Item => true;

	const calibrateGridItem = computed<Item>(() => ({
		key: 'calibrate-grid',
		label: 'Calibrate grid',
		iconComponents: [GridIcon],
		severity: 'secondary',
		command: () => artillery.viewportControl.calibrateGrid(),
	}));

	const readyToFireItem = computed<Item>(() => ({
		key: 'ready-to-fire',
		label: 'Ready to fire',
		icons: [
			`pi ${artillery.sharedState.currentState.value.readyToFire ? 'pi-play-circle' : 'pi-pause-circle'}`,
		],
		severity: artillery.sharedState.currentState.value.readyToFire
			? 'success'
			: 'danger',
		filled: true,
		command: () => {
			artillery.sharedState.currentState.value.readyToFire =
				!artillery.sharedState.currentState.value.readyToFire;
			syncedRoom.updateReadyToFire();
		},
	}));

	const screenshotItem = computed<Item>(() => {
		const hasScreenshot = !!artillery.viewportControl.screenShot.value;
		return {
			key: 'screenshot',
			label: hasScreenshot ? 'Clear screenshot' : 'Take screenshot',
			icons: hasScreenshot ? ['pi pi-camera', 'pi pi-times'] : ['pi pi-camera'],
			severity: hasScreenshot ? 'danger' : 'secondary',
			command: async () => {
				if (artillery.viewportControl.screenShot.value) {
					artillery.viewportControl.screenShot.value = null;
				} else {
					await artillery.viewportControl.captureScreenShot();
				}
			},
		};
	});

	const isConnected = computed(
		() =>
			serverConnection.connectionState.value === ServerConnectionState.connected
	);
	const connectedItem = computed<Item>(() => ({
		key: 'sync',
		label: isConnected.value ? 'Connected' : 'Disconnected',
		icons: ['pi pi-sync'],
		severity: isConnected.value
			? 'success'
			: settings.value.sync
				? 'danger'
				: 'secondary',
		command: () =>
			(interfaceVisibility.value.syncSettings =
				!interfaceVisibility.value.syncSettings),
	}));

	const mapDataState = computed(
		() => hexMap.value?.dataStatus.state ?? 'unused'
	);
	const mapDataUpdatedAt = computed(() => hexMap.value?.dataStatus.updatedAt);
	// Loading can take just a few milliseconds, too short to notice
	const showMapDataLoading = refAutoReset(false, 500);
	watch(mapDataState, (state) => {
		if (state === 'loading') showMapDataLoading.value = true;
	});
	const mapDataItem = computed<Item>(() => {
		const item = {
			key: 'map-data',
			icons: ['pi pi-globe'],
			severity: 'secondary',
			command: () => hexMap.value?.refreshData(),
		};
		if (mapDataState.value === 'loading' || showMapDataLoading.value) {
			return {
				...item,
				label: 'Loading map data',
				icons: ['pi pi-spinner pi-spin'],
			};
		}
		if (mapDataState.value === 'failed') {
			return {
				...item,
				label: 'Failed to load map data, click to try again',
				severity: 'danger',
			};
		}
		if (mapDataState.value === 'unused') {
			return { ...item, label: 'No map data in use' };
		}
		const updateTime = new Date(mapDataUpdatedAt.value!).toLocaleTimeString();
		return {
			...item,
			label: `Map data updated at ${updateTime}, click to refresh`,
		};
	});

	const items = computed<Item[]>(() => {
		const output = [
			readyToFireItem.value,
			{
				key: 'settings',
				label: 'Settings',
				icons: ['pi pi-cog'],
				severity: 'secondary',
				command: () =>
					(interfaceVisibility.value.settings =
						!interfaceVisibility.value.settings),
			},
			connectedItem.value,
			{
				key: 'help',
				label: 'Help',
				icons: ['pi pi-question-circle'],
				severity: 'secondary',
				command: showHelp,
			},
		];

		if (
			settings.value.backdropMode === BackdropMode.Grid &&
			isTransparent.value
		) {
			output.unshift(calibrateGridItem.value, screenshotItem.value);
		}
		if (settings.value.backdropMode === BackdropMode.Map) {
			output.splice(1, 0, mapDataItem.value);
		}

		return output;
	});
</script>
