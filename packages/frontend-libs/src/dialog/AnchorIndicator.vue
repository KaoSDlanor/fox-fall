<template>
	<div
		class="AnchorIndicator__container"
		:style="{
			justifySelf: props.anchor.x,
			alignSelf: props.anchor.y,
			translate: `${OUTWARD_OFFSET[props.anchor.x]} ${OUTWARD_OFFSET[props.anchor.y]}`,
		}"
	>
		<AnchorIcon />
	</div>
</template>

<style lang="scss">
	@use '@/styles/constants' as constants;
	@use '@/styles/mixins/surface' as surface;

	.AnchorIndicator__container {
		position: fixed;
		z-index: 1;
		width: 1.6em;
		height: 1.6em;
		box-sizing: border-box;

		display: grid;
		place-items: center;

		color: constants.$accent;
		border-radius: 50%;
		@include surface.panel();
		border-color: constants.$accent;
		pointer-events: none;

		.icon {
			color: inherit;
		}
	}
</style>

<script setup lang="ts">
	import AnchorIcon from '@/icons/AnchorIcon.vue';
	import type { Anchor } from './position';

	const OUTWARD_OFFSET = { start: '-40%', center: '0%', end: '40%' };

	const props = defineProps<{ anchor: Anchor }>();
</script>
