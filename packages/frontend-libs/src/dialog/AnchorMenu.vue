<template>
	<div ref="containerElement" popover class="AnchorMenu__container">
		<div class="AnchorMenu__screen">
			<button
				v-for="option in ANCHOR_OPTIONS"
				:key="option.label"
				type="button"
				class="AnchorMenu__option"
				:class="{ 'AnchorMenu__option--active': isActive(option.anchor) }"
				:style="{
					justifyContent: option.anchor.x,
					alignItems: option.anchor.y,
				}"
				:title="`Always anchor ${option.label}`"
				:aria-pressed="props.locked && isActive(option.anchor)"
				@click="emit('select', option.anchor)"
			>
				<span class="AnchorMenu__option-marker" />
			</button>
		</div>
		<PrimeButton
			variant="text"
			:severity="props.locked ? 'secondary' : undefined"
			:icon="props.locked ? undefined : 'pi pi-check'"
			label="Automatic"
			title="Anchor to the closest corner of the screen"
			:aria-pressed="!props.locked"
			@click="emit('select', undefined)"
		/>
		<hr class="AnchorMenu__divider" />
		<PrimeButton
			variant="text"
			severity="secondary"
			icon="pi pi-undo"
			label="Reset position"
			:disabled="!props.resettable"
			@click="onReset"
		/>
	</div>
</template>

<style lang="scss">
	@use '@/styles/constants' as constants;
	@use '@/styles/mixins/surface' as surface;

	.AnchorMenu__container {
		padding: 0.6em;
		@include surface.floating-panel();

		&:popover-open {
			display: grid;
			gap: 0.3em;
		}

		@supports (position-area: top) {
			inset: auto;
			margin: 0.5em 0;
			position-area: top span-left;
			position-try-fallbacks:
				flip-block,
				flip-inline,
				flip-block flip-inline;
		}

		.p-button {
			justify-content: flex-start;
			font-size: inherit;
			--p-button-padding-x: 0.5em;
			--p-button-padding-y: 0.3em;
		}
	}

	.AnchorMenu__screen {
		width: 12em;
		aspect-ratio: 16 / 9;

		display: grid;
		grid-template: repeat(3, minmax(0, 1fr)) / repeat(3, minmax(0, 1fr));

		background: constants.$field;
		border: 1px solid constants.$line;
		border-radius: constants.$field_radius;
	}

	.AnchorMenu__option {
		display: flex;
		padding: 0.25em;
		background: none;
		border: none;
		cursor: pointer;
	}

	.AnchorMenu__option-marker {
		width: 1.8em;
		height: 1em;
		box-sizing: border-box;
		border: 1px solid constants.$muted;
		border-radius: constants.$field_radius;

		.AnchorMenu__option:hover & {
			background: constants.$muted;
		}

		.AnchorMenu__option--active & {
			border-color: constants.$accent;
		}

		.AnchorMenu__option--active[aria-pressed='true'] & {
			background: constants.$accent;
		}
	}

	.AnchorMenu__divider {
		width: 100%;
		margin: 0;
		border: none;
		border-top: 1px solid constants.$line;
	}
</style>

<script setup lang="ts">
	import { useEventListener } from '@vueuse/core';
	import PrimeButton from 'primevue/button';
	import { shallowRef } from 'vue';
	import type { Anchor } from './position';

	const ANCHOR_OPTIONS: { label: string; anchor: Anchor }[] = [
		{ label: 'top left', anchor: { x: 'start', y: 'start' } },
		{ label: 'top center', anchor: { x: 'center', y: 'start' } },
		{ label: 'top right', anchor: { x: 'end', y: 'start' } },
		{ label: 'center left', anchor: { x: 'start', y: 'center' } },
		{ label: 'center', anchor: { x: 'center', y: 'center' } },
		{ label: 'center right', anchor: { x: 'end', y: 'center' } },
		{ label: 'bottom left', anchor: { x: 'start', y: 'end' } },
		{ label: 'bottom center', anchor: { x: 'center', y: 'end' } },
		{ label: 'bottom right', anchor: { x: 'end', y: 'end' } },
	];

	const props = defineProps<{
		anchor: Anchor;
		locked: boolean;
		resettable: boolean;
	}>();

	const emit = defineEmits<{
		(event: 'select', anchor: Anchor | undefined): void;
		(event: 'reset'): void;
	}>();

	const containerElement = shallowRef<HTMLDivElement>(null!);

	const isActive = (anchor: Anchor) =>
		anchor.x === props.anchor.x && anchor.y === props.anchor.y;

	const close = () => containerElement.value.hidePopover();
	useEventListener('blur', close);

	const onReset = () => {
		emit('reset');
		close();
	};

	defineExpose({ close });
</script>
