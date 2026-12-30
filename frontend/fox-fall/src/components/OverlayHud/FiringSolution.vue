<template>
	<FoxDialog
		persist-position-id="firing-solution"
		:default-position-override="defaultPosition"
		:disable-close="true"
		v-model:pinned="interfaceVisibility.firingSolutionWhenClosed"
		:visible="artillery.overlayOpen.value"
		class="FiringSolution__dialog"
	>
		<template #header>Firing solution</template>
		<div class="FiringSolution__information">
			<div class="FiringSolution__pair">
				<SelectOneUnit
					class="FiringSolution__unit"
					:white-list="{ type: [UnitType.Artillery] }"
					placeholder="No gun"
					:enable-clear="false"
					:model-value="artillery.getFiringUnit(UnitType.Artillery)?.id"
					@update:model-value="artillery.chooseFiringUnit($event!)"
				/>
				<i class="pi pi-arrow-right" />
				<SelectOneUnit
					class="FiringSolution__unit"
					:white-list="{ type: [UnitType.Target] }"
					placeholder="No target"
					:enable-clear="false"
					:model-value="artillery.getFiringUnit(UnitType.Target)?.id"
					@update:model-value="artillery.chooseFiringUnit($event!)"
				/>
			</div>
			<FiringSolutionInputs
				class="FiringSolution__inputs"
				distance-label="Rounded distance"
			/>
			<span
				class="FiringSolution__exact"
				:class="{
					'FiringSolution__exact--invalid':
						!artillery.isFiringSolutionInRange.value,
				}"
			>
				Exact
				{{ formatDistance(artillery.selectedFiringVector.value?.distance ?? 0) }}
			</span>
		</div>
	</FoxDialog>
</template>

<style lang="scss">
	.FiringSolution__dialog {
		top: auto;
		right: auto;

		.FoxDialog__header {
			--header-focused-background: color-mix(
				in srgb,
				var(--color-selected),
				white 25%
			);
			--p-button-text-primary-hover-background: var(--color-highlight);
			--p-button-text-primary-active-background: var(--color-highlight);
			--p-button-text-secondary-color: rgba(0, 0, 0, 0.6);
			--p-button-text-secondary-hover-background: rgba(0, 0, 0, 0.15);

			color: var(--color-primary-contrast);
			background: var(--color-selected);
			border-bottom-color: transparent;

			&::before {
				display: none;
			}
		}

		.FoxDialog__header-action--active {
			background: var(--color-panel);
		}
	}

	.FiringSolution__pair {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
		align-items: center;
		gap: 0.25em;
		margin-bottom: 0.6em;

		> .pi {
			color: var(--color-muted);
			font-size: 0.8em;
		}
	}

	.FiringSolution__unit {
		.FoxSelect__label {
			min-width: 0;
		}

		.FoxSelect__icon {
			flex: none;
		}

		.FoxSelect__label-text {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}

		+ .FoxSelect__options {
			position-try-order: most-height;
		}
	}

	.FiringSolution__information {
		box-sizing: border-box;
		width: 21em;
		padding: 0.6em 0.8em;

		.FiringSolution__inputs {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			font-size: 2em;
		}
	}

	.FiringSolution__exact {
		color: var(--color-muted);

		&--invalid {
			color: var(--p-red-400);
		}
	}
</style>

<script setup lang="ts">
	import { useWindowSize } from '@vueuse/core';
	import { computed } from 'vue';
	import { UnitType } from '@packages/data/dist/artillery/unit';
	import FoxDialog from '@packages/frontend-libs/dist/FoxDialog.vue';
	import FiringSolutionInputs from '@/components/inputs/FiringSolutionInputs.vue';
	import SelectOneUnit from '@/components/inputs/select-unit/SelectOneUnit.vue';
	import { formatDistance } from '@/lib/format';
	import { artillery, interfaceVisibility } from '@/lib/globals';
	import { useToggleButtonStore } from '@/stores/toggle-button';

	const toggleButtonStore = useToggleButtonStore();
	const windowSize = useWindowSize();
	const defaultPosition = computed(() => ({
		bottom: 0,
		right: (toggleButtonStore.sizeX * 100) / windowSize.width.value,
	}));
</script>
