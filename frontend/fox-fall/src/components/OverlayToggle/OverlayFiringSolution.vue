<template>
	<div
		class="OverlayFiringSolution__container"
		v-if="artillery.selectedFiringVector.value"
		@keydown.stop
		@keydown.esc="onEscape"
	>
		<FiringSolutionInputs distance-label="Distance" />
	</div>
</template>

<style lang="scss">
	@use '@packages/frontend-libs/src/styles/mixins/surface' as surface;

	.OverlayFiringSolution__container {
		box-sizing: border-box;
		height: var(--button-size);
		padding: 0 0.6em;

		display: flex;
		flex-direction: row;
		align-items: center;

		color: var(--color-primary);
		border-radius: 0.2em;
		@include surface.panel();

		font-size: calc(0.38 * var(--button-size));
		pointer-events: auto;
	}
</style>

<script setup lang="ts">
	import FiringSolutionInputs from '@/components/inputs/FiringSolutionInputs.vue';
	import { artillery } from '@/lib/globals';

	const onEscape = (event: KeyboardEvent) => {
		(event.target as HTMLElement).blur();
		artillery.checkWindowFocus();
	};
</script>
