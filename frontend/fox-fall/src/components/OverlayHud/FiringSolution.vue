<template>
	<FoxDialog
		persist-position-id="firing-solution"
		:default-position-override="defaultPosition"
		:disable-close="true"
		v-model:pinned="interfaceVisibility.firingSolutionWhenClosed"
		:visible="artillery.overlayOpen.value"
		class="FiringSolution__dialog"
	>
		<template #header>
			<span
				class="FiringSolution__pair"
				v-if="artillery.selectedFiringPair.value"
			>
				<Component
					:is="
						getUnitIcon(
							artillery.sharedState.currentState.value.unitMap,
							artillery.selectedFiringPair.value.artillery
						)
					"
				/>
				{{
					getUnitLabel(
						artillery.sharedState.currentState.value.unitMap,
						artillery.selectedFiringPair.value.artillery
					)
				}}
				<i class="pi pi-arrow-right" />
				<Component
					:is="
						getUnitIcon(
							artillery.sharedState.currentState.value.unitMap,
							artillery.selectedFiringPair.value.target
						)
					"
				/>
				{{
					getUnitLabel(
						artillery.sharedState.currentState.value.unitMap,
						artillery.selectedFiringPair.value.target
					)
				}}
			</span>
			<template v-else>Firing solution</template>
		</template>
		<div class="FiringSolution__information">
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
	}

	.FiringSolution__pair {
		display: flex;
		flex-direction: row;
		align-items: center;
		gap: 0.4em;

		.pi {
			color: var(--color-muted);
			font-size: 0.8em;
		}
	}

	.FiringSolution__information {
		padding: 0.6em 0.8em;
	}

	.FiringSolution__inputs {
		font-size: 2em;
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
	import FoxDialog from '@packages/frontend-libs/dist/FoxDialog.vue';
	import FiringSolutionInputs from '@/components/inputs/FiringSolutionInputs.vue';
	import { formatDistance } from '@/lib/format';
	import { artillery, interfaceVisibility } from '@/lib/globals';
	import { getUnitIcon, getUnitLabel } from '@/lib/unit';
	import { useToggleButtonStore } from '@/stores/toggle-button';

	const toggleButtonStore = useToggleButtonStore();
	const windowSize = useWindowSize();
	const defaultPosition = computed(() => ({
		bottom: 0,
		right: (toggleButtonStore.sizeX * 100) / windowSize.width.value,
	}));
</script>
