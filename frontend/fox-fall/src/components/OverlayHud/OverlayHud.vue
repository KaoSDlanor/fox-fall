<template>
	<div class="Hud__container" :style="{ 'z-index': LAYER.HUD }">
		<div class="Hud__top">
			<BackdropTabs />
			<div class="Hud__banner" v-if="artillery.unitSelector.value != null">
				{{
					artillery.unitSelector.value.prompt ?? 'Click on a unit to select it'
				}}
			</div>
		</div>

		<div class="Hud__viewport-controls">
			<PrimeButton
				class="Dock__button"
				:variant="settings.lockPan ? undefined : 'text'"
				:severity="settings.lockPan ? undefined : 'secondary'"
				@pointerdown.stop="settings.lockPan = !settings.lockPan"
				title="Lock pan"
			>
				<DragIcon />
			</PrimeButton>
			<!--
			<PrimeButton
				class="Dock__button"
				raised
				:severity="settings.lockRotate ? 'danger' : 'secondary'"
				@pointerdown.stop="settings.lockRotate = !settings.lockRotate"
				title="Lock rotation"
			>
				<RotateIcon />
			</PrimeButton>
			-->
			<PrimeButton
				class="Dock__button"
				:variant="settings.lockZoom ? undefined : 'text'"
				:severity="settings.lockZoom ? undefined : 'secondary'"
				@pointerdown.stop="settings.lockZoom = !settings.lockZoom"
				title="Lock zoom"
			>
				<ZoomIcon />
			</PrimeButton>
			<PrimeButton
				class="Dock__button"
				variant="text"
				severity="secondary"
				:disabled="settings.lockPan"
				@pointerdown.stop="fitUnitsOnScreen()"
				title="Fit all units on screen"
			>
				<i class="pi pi-expand" />
			</PrimeButton>
		</div>

		<DebugInfo />

		<UnitSettings
			:unit-id="artillery.selectedUnit.value || undefined"
			:persist-position-id="`unit-settings`"
			:visible="true"
			@update:visible="!$event && (artillery.selectedUnit.value = null)"
			:is-base-unit="true"
		/>

		<UnitSettings
			v-for="unitId in separatedUnits"
			:key="unitId"
			:unit-id="unitId"
			:default-position-override="{
				top: 50,
				left: 50,
				centerX: true,
				centerY: true,
			}"
			:visible="true"
			@update:visible="
				!$event &&
					separatedUnits.delete(unitId) &&
					artillery.selectedUnit.value === unitId &&
					(artillery.selectedUnit.value = null)
			"
		/>

		<WindSettings />
		<FiringSolution />

		<Dock />
	</div>
</template>

<style lang="scss">
	@use '@packages/frontend-libs/src/styles/mixins/surface' as surface;

	.Hud__container {
		display: contents;
	}

	.Hud__top {
		position: fixed;
		top: 0;
		left: 50%;
		transform: translateX(-50%);

		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.5em;
	}

	.Hud__banner {
		padding: 1em;
		border: 1px solid;

		background: black;
		opacity: 0.8;

		pointer-events: none;
	}

	.Hud__viewport-controls {
		$corner_cut: 0.8rem;

		position: fixed;
		top: 0.35em;
		right: 0.35em;

		display: flex;
		gap: 0.1rem;
		padding: 0.2rem;

		@include surface.cut-corners(0 $corner_cut 0 0);
		@include surface.floating-panel();

		.Dock__button:last-child {
			@include surface.cut-corners(0 $corner_cut 0 0);
		}
	}
</style>

<script setup lang="ts">
	import PrimeButton from 'primevue/button';
	import { ref, watch } from 'vue';
	import DragIcon from '@packages/frontend-libs/dist/icons/DragIcon.vue';
	// import RotateIcon from '@packages/frontend-libs/dist/icons/RotateIcon.vue';
	import ZoomIcon from '@packages/frontend-libs/dist/icons/ZoomIcon.vue';
	import { useScopePerSetEntry } from '@packages/frontend-libs/dist/scope';
	import BackdropTabs from '@/components/OverlayHud/BackdropTabs.vue';
	import DebugInfo from '@/components/OverlayHud/DebugInfo.vue';
	import Dock from '@/components/OverlayHud/Dock.vue';
	import FiringSolution from '@/components/OverlayHud/FiringSolution.vue';
	import UnitSettings from '@/components/OverlayHud/UnitSettings.vue';
	import WindSettings from '@/components/OverlayHud/WindSettings.vue';
	import { LAYER } from '@/lib/constants/ui';
	import { artillery } from '@/lib/globals';
	import { settings } from '@/lib/settings';
import { provideUnitSettingsOpen } from '@/contexts/unit-settings-open';

	const fitUnitsOnScreen = async () => {
		await artillery.viewport.value.withSmoothing(async () => {
			artillery.resetViewport();
		});
	};

	const separatedUnits = ref<Set<string>>(new Set());
	provideUnitSettingsOpen(separatedUnits);

	useScopePerSetEntry(
		separatedUnits,
		(unitId) => {
			watch(
				() => artillery.sharedState.currentState.value.unitMap[unitId],
				(unit) => {
					if (unit == null) {
						separatedUnits.value.delete(unitId);
					}
				},
				{
					immediate: true,
					flush: 'sync',
				}
			);
		},
		'sync'
	);
</script>
