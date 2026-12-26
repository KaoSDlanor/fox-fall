<template>
	<PrimeDock :model="items" @pointerdown.stop>
		<template #item="{ item }">
			<PrimeButton
				v-if="isItem(item)"
				class="Dock__button"
				raised
				:severity="item.severity"
				:disabled="item.disabled"
				@click.stop="
					() =>
						artillery.sharedState.produceUpdate(() =>
							withHandling(() => item.command())
						)
				"
				@pointerenter="(event) => (tooltip = { label: item.label, event })"
				@pointerleave="tooltip = null"
			>
				<i v-for="icon in item.icons" :class="icon" />
				<Component
					v-for="iconComponent in item.iconComponents"
					:is="iconComponent"
				/>
			</PrimeButton>
		</template>
	</PrimeDock>

	<PrimePopover
		ref="primePopover"
		:dismissable="false"
		append-to=".App__container"
	>
		{{ tooltip?.label }}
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
	.Dock__button {
		width: 3rem;
		height: 3rem;
		padding: 0;

		> :not(:first-child) {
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
	import Settings from '@/components/OverlayHud/Settings.vue';
	import SyncSettings from '@/components/OverlayHud/SyncSettings.vue';
	import {
		artillery,
		interfaceVisibility,
		serverConnection,
		syncedRoom,
	} from '@/lib/globals';
	import { BackdropMode, settings } from '@/lib/settings';
	import { ServerConnectionState } from '@/mixins/server-connection';
	import PrimeButton from 'primevue/button';
	import PrimeDock from 'primevue/dock';
	import PrimePopover from 'primevue/popover';
	import { computed, shallowRef, watch } from 'vue';

	const primePopover = shallowRef<InstanceType<typeof PrimePopover> | null>(
		null
	);
	const tooltip = shallowRef<{ label: string; event: MouseEvent } | null>(null);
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
				'1. With the in-game map open, click "Calibrate grid" in the bottom bar. Drag from one corner of a grid square on the map to the opposite corner.',
				`2. Right click your gun's position and choose Artillery, then its shell and model.`,
				'3. Right click what you want to hit and choose Target.',
				'4. In the Wind panel, enter your best estimate of the wind: the direction it is blowing towards, and its strength as the Tier.',
				'5. Aim your gun using the Rounded Distance and Azimuth in the Firing Solution panel.',
				'If you have several guns or targets, select or pin the ones you want to use.',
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
				'Drag a unit: move it',
				'Buttons in the top right: lock panning, lock zooming, fit all units on screen',
				'',
				'KEYBOARD (click the map first)',
				'Arrow keys: move the view (hold Shift to move one grid square)',
				'Ctrl + Z / Ctrl + Y: undo / redo',
			].join('\n')
		);
	};

	type Item = {
		label: string;
		icons?: string[];
		iconComponents?: any[];
		severity?: string;
		disabled?: boolean;
		command: () => void;
	};
	const isItem = (_item: any): _item is Item => true;

	const calibrateGridItem = computed<Item>(() => ({
		label: 'Calibrate grid',
		iconComponents: [GridIcon],
		severity: 'secondary',
		command: () => artillery.viewportControl.calibrateGrid(),
	}));

	const readyToFireItem = computed<Item>(() => ({
		label: 'Ready to fire',
		icons: [
			`pi ${artillery.sharedState.currentState.value.readyToFire ? 'pi-play-circle' : 'pi-pause-circle'}`,
		],
		severity: artillery.sharedState.currentState.value.readyToFire
			? 'success'
			: 'danger',
		command: () => {
			artillery.sharedState.currentState.value.readyToFire =
				!artillery.sharedState.currentState.value.readyToFire;
			syncedRoom.updateReadyToFire();
		},
	}));

	const screenshotItem = computed<Item>(() => {
		const hasScreenshot = !!artillery.viewportControl.screenShot.value;
		return {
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
		label: isConnected.value ? 'Connected' : 'Disconnected',
		icons: ['pi pi-sync'],
		severity: isConnected.value ? 'success' : 'danger',
		command: () =>
			(interfaceVisibility.value.syncSettings =
				!interfaceVisibility.value.syncSettings),
	}));

	const items = computed<Item[]>(() => {
		const output = [
			readyToFireItem.value,
			{
				label: 'Settings',
				icons: ['pi pi-cog'],
				severity: 'secondary',
				command: () =>
					(interfaceVisibility.value.settings =
						!interfaceVisibility.value.settings),
			},
			connectedItem.value,
			{
				label: 'Help',
				icons: ['pi pi-question-circle'],
				severity: 'secondary',
				command: showHelp,
			},
		];

		if (
			settings.value.backdropMode === BackdropMode.Grid &&
			settings.value.transparentOverlay
		) {
			output.unshift(calibrateGridItem.value, screenshotItem.value);
		}

		return output;
	});
</script>
