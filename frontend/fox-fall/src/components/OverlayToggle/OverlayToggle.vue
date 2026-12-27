<template>
	<div
		class="OverlayToggle__container MouseCapture"
		:style="{ '--_scale': settings.toggleButtonScale }"
	>
		<OverlayFiringSolution
			v-if="
				overlayActive &&
				!overlayOpen &&
				interfaceVisibility.firingSolutionWhenClosed
			"
		/>
		<div ref="buttonAreaElement" class="OverlayToggle__button-area">
			<button
				v-if="overlayActive"
				class="OverlayToggle__button"
				@pointerdown.prevent="executeToggle"
			>
				<ShellIcon class="OverlayToggle__icon" />
			</button>
		</div>
	</div>
</template>

<style lang="scss">
	@use '@packages/frontend-libs/src/styles/mixins/surface' as surface;

	.OverlayToggle__container {
		--_scale: 1;

		position: fixed;
		bottom: 0;
		right: 0;

		display: flex;
		flex-direction: row;
		align-items: center;

		pointer-events: none;
		user-select: none;

		--button-size: round(calc(3rem * var(--_scale)), 1px);
	}

	.OverlayToggle__button-area {
		display: flex;
		padding: 0.5em;
	}

	.OverlayToggle__button {
		position: relative;
		width: var(--button-size);
		height: var(--button-size);
		padding: 0;
		@include surface.panel();
		border-radius: calc(0.08 * var(--button-size));
		cursor: pointer;
		pointer-events: auto;
	}

	.OverlayToggle__icon {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: contain;
	}
</style>

<script setup lang="ts">
	import ShellIcon from '@packages/frontend-libs/dist/icons/artillery/shell/300mm.vue';
	import OverlayFiringSolution from './OverlayFiringSolution.vue';
	import { isOverlay } from '@/lib/constants';
	import { interfaceVisibility } from '@/lib/globals';
	import { settings } from '@/lib/settings';
	import { useToggleButtonStore } from '@/stores/toggle-button';
	import { useElementBounding } from '@vueuse/core';
	import { ref, watchEffect } from 'vue';

	const buttonAreaElement = ref<HTMLDivElement | null>(null);
	const overlayOpen = defineModel('overlayOpen', {
		type: Boolean,
		required: true,
	});

	const toggleButtonStore = useToggleButtonStore();

	const overlayActive = isOverlay;

	const onOverlayToggled = (isOverlayVisible: boolean) => {
		overlayOpen.value = isOverlayVisible;
	};
	const executeToggle = () => {
		window.electronApi?.toggleOverlay();
	};

	if (overlayActive) {
		window.electronApi?.onOverlayToggled(onOverlayToggled);
		window.electronApi?.getOverlayOpen().then(onOverlayToggled);
	} else {
		overlayOpen.value = true;
	}

	const bounding = useElementBounding(buttonAreaElement);
	watchEffect(() => {
		toggleButtonStore.setSize(bounding.width.value, bounding.height.value);
	});
</script>
