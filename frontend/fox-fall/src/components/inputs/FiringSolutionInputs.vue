<template>
	<div class="FiringSolutionInputs__container">
		<div
			class="FiringSolutionInputs__field"
			:class="{
				'FiringSolutionInputs__field--invalid':
					!artillery.isFiringSolutionInRange.value,
			}"
			@focusin="editingDistance = true"
			@focusout="editingDistance = false"
		>
			<label>
				{{ editingDistance ? 'Exact distance' : props.distanceLabel }}
			</label>
			<div class="FiringSolutionInputs__value">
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
				<span class="FiringSolutionInputs__formatted-value">
					{{ solution ? formatDistance(solution.distance) : '–' }}
				</span>
			</div>
		</div>
		<div class="FiringSolutionInputs__field">
			<label>Azimuth</label>
			<div class="FiringSolutionInputs__value">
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
				<span class="FiringSolutionInputs__formatted-value">
					{{ solution ? formatAzimuth(solution.azimuth) : '–' }}
				</span>
			</div>
		</div>
		<CopyButton
			class="FiringSolutionInputs__copy"
			:text="solutionText"
			@copied="artillery.checkWindowFocus()"
		/>
	</div>
</template>

<style lang="scss">
	$field_padding: 0.2em;
	$input_height: calc(1.4em + 2px);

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
			min-width: 3em;
			padding: 0.1em $field_padding;
			font-weight: inherit;
			line-height: inherit;
		}

		.FoxText__icons-after {
			margin-left: 0.5em;
			font-size: 0.5em;
		}

		&--invalid {
			.FiringSolutionInputs__formatted-value,
			.FoxText__input {
				color: var(--p-red-400);
			}
		}
	}

	.FiringSolutionInputs__value {
		display: grid;
		align-items: center;

		> * {
			grid-area: 1 / 1;
		}
	}

	.FiringSolutionInputs__copy {
		align-self: flex-end;
		width: $input_height;
		height: $input_height;
		padding: 0;

		.pi {
			font-size: 0.6em;
		}
	}

	.FiringSolutionInputs__formatted-value {
		padding: 0 calc($field_padding + 1px);
		pointer-events: none;
		white-space: nowrap;

		.FiringSolutionInputs__value:focus-within & {
			visibility: hidden;
		}
	}

	.FiringSolutionInputs__value:not(:focus-within) .FoxText__input {
		opacity: 0;
	}
</style>

<script setup lang="ts">
	import { computed, ref, shallowRef } from 'vue';
	import { Vector } from '@packages/data/dist/artillery/vector';
	import { withHandling } from '@packages/frontend-libs/dist/error';
	import DirectionInput from '@packages/frontend-libs/dist/inputs/DirectionInput/DirectionInput.vue';
	import DistanceInput from '@packages/frontend-libs/dist/inputs/DistanceInput.vue';
	import CopyButton from '@/components/inputs/CopyButton.vue';
	import { formatAzimuth, formatDistance } from '@/lib/format';
	import { artillery } from '@/lib/globals';
	import { useFieldGroup } from '@/mixins/form';

	const props = defineProps<{
		distanceLabel: string;
	}>();

	const distanceInput = shallowRef<InstanceType<typeof DistanceInput>>(null!);
	const azimuthInput = shallowRef<InstanceType<typeof DirectionInput>>(null!);
	const editingDistance = ref(false);
	const solution = artillery.selectedFiringVectorWithRounding;
	const solutionText = computed(() => {
		if (solution.value == null) return undefined;
		const { distance, azimuth } = solution.value;
		return `DIST: ${formatDistance(distance)}\t AZI: ${azimuth.toFixed(1)}`;
	});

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
