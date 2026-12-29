<template>
	<div class="FiringSolutionInputs__container">
		<div
			class="FiringSolutionInputs__field"
			:class="{
				'FiringSolutionInputs__field--editing': editingDistance,
				'FiringSolutionInputs__field--invalid':
					!artillery.isFiringSolutionInRange.value,
			}"
			@focusin="editingDistance = true"
			@focusout="editingDistance = false"
		>
			<label>
				{{ editingDistance ? 'Exact distance' : props.distanceLabel }}
			</label>
			<div class="FiringSolutionInputs__distance">
				<DistanceInput
					ref="distanceInput"
					:model-value="artillery.selectedFiringVector.value?.distance ?? 0"
					@update:model-value="
						update({
							distance: $event,
							azimuth: artillery.selectedFiringVector.value?.azimuth ?? 0,
						})
					"
				/>
				<span class="FiringSolutionInputs__rounded-distance">
					{{
						formatDistance(
							artillery.selectedFiringVectorWithRounding.value?.distance ?? 0
						)
					}}
				</span>
			</div>
		</div>
		<div class="FiringSolutionInputs__field">
			<label>Azimuth</label>
			<DirectionInput
				ref="azimuthInput"
				:model-value="artillery.selectedFiringVector.value?.azimuth ?? 0"
				@update:model-value="
					update({
						distance: artillery.selectedFiringVector.value?.distance ?? 0,
						azimuth: $event,
					})
				"
			/>
		</div>
	</div>
</template>

<style lang="scss">
	$field_padding: 0.2em;

	.FiringSolutionInputs__container {
		display: flex;
		flex-direction: row;
		gap: 0.65em;

		font-family: var(--font-numbers);
		font-weight: 600;
		line-height: 1.2;
	}

	.FiringSolutionInputs__field {
		> label:first-child {
			display: block;
			margin-bottom: 0.25em;
			color: var(--color-muted);
			font-size: 0.5em;
			font-weight: 400;
			white-space: nowrap;
		}

		.FoxText__input {
			field-sizing: content;
			min-width: 2.5em;
			padding: 0.1em $field_padding;
			font-weight: inherit;
			line-height: inherit;
		}

		.FoxText__icons-after {
			font-size: 0.5em;
		}

		&--invalid {
			.FiringSolutionInputs__rounded-distance,
			.FoxText__input {
				color: var(--p-red-400);
			}
		}
	}

	.FiringSolutionInputs__distance {
		display: grid;
		align-items: center;

		> * {
			grid-area: 1 / 1;
		}
	}

	.FiringSolutionInputs__rounded-distance {
		padding: 0 calc($field_padding + 1px);
		pointer-events: none;
		white-space: nowrap;

		.FiringSolutionInputs__field--editing & {
			visibility: hidden;
		}
	}

	.FiringSolutionInputs__field:not(.FiringSolutionInputs__field--editing)
		.FiringSolutionInputs__distance
		.FoxText__input {
		opacity: 0;
	}
</style>

<script setup lang="ts">
	import { computed, ref, shallowRef } from 'vue';
	import { Vector } from '@packages/data/dist/artillery/vector';
	import { withHandling } from '@packages/frontend-libs/dist/error';
	import DirectionInput from '@packages/frontend-libs/dist/inputs/DirectionInput/DirectionInput.vue';
	import DistanceInput from '@packages/frontend-libs/dist/inputs/DistanceInput.vue';
	import { formatDistance } from '@/lib/format';
	import { artillery } from '@/lib/globals';
	import { useFieldGroup } from '@/mixins/form';

	const props = defineProps<{
		distanceLabel: string;
	}>();

	const distanceInput = shallowRef<InstanceType<typeof DistanceInput>>(null!);
	const azimuthInput = shallowRef<InstanceType<typeof DirectionInput>>(null!);
	const editingDistance = ref(false);

	const update = (firingVector: { distance: number; azimuth: number }) => {
		artillery.sharedState.produceUpdate(() =>
			withHandling(() => {
				artillery.selectedFiringVector.value =
					Vector.fromAngularVector(firingVector);
			})
		);
	};

	useFieldGroup({
		inputs: computed(() => [distanceInput.value, azimuthInput.value]),
		onLastSubmit() {
			artillery.checkWindowFocus();
		},
	});
</script>
