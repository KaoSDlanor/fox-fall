<template>
	<div class="BackdropTabs__container" role="tablist" @pointerdown.stop>
		<PrimeButton
			v-for="tab in TABS"
			:key="tab.mode"
			class="BackdropTabs__tab"
			role="tab"
			variant="text"
			:severity="tab.mode === settings.backdropMode ? undefined : 'secondary'"
			:aria-selected="tab.mode === settings.backdropMode"
			:label="tab.label"
			@click="selectMode(tab.mode)"
		/>
	</div>
</template>

<style lang="scss">
	@use '@packages/frontend-libs/src/styles/constants' as constants;
	@use '@packages/frontend-libs/src/styles/mixins/surface' as surface;

	.BackdropTabs__container {
		display: flex;
		@include surface.cut-corners(0 0 0.6em 0.6em);
		@include surface.floating-panel();
		border-top: none;

		.BackdropTabs__tab {
			border-radius: 0;
			corner-shape: inherit;
			font-size: 0.8em;
			--p-button-padding-x: 1.1em;
			--p-button-padding-y: 0.45em;

			&:first-child {
				border-bottom-left-radius: inherit;
			}
			&:last-child {
				border-bottom-right-radius: inherit;
			}
			&[aria-selected='true']::after {
				content: '';
				position: absolute;
				inset: auto 0 0;
				height: 2px;
				background: constants.$accent;
			}
		}
	}
</style>

<script setup lang="ts">
	import PrimeButton from 'primevue/button';
	import { BackdropMode, saveSettings, settings } from '@/lib/settings';

	const TABS = [
		{ mode: BackdropMode.Grid, label: 'Grid' },
		{ mode: BackdropMode.Map, label: 'Map' },
		{ mode: BackdropMode.None, label: 'None' },
	];

	const selectMode = (mode: BackdropMode) => {
		settings.value.backdropMode = mode;
		saveSettings();
	};
</script>
