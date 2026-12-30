<template>
	<ContextRadial
		v-if="!finished"
		ref="contextRadial"
		class="ContextRadialWarmUp__menu"
		inert
	/>
</template>

<style lang="scss">
	.ContextRadialWarmUp__menu {
		top: 50%;
		left: 50%;
		opacity: 0.001; // Invisible, but at 0 the browser would skip drawing it
	}
</style>

<script setup lang="ts">
	// The GPU has to compile shaders the first time the menu is drawn, which takes longer than its opening animation.
	// Drawing it once at startup gets that out of the way before the user opens it.
	import { onMounted, ref, shallowRef } from 'vue';
	import ContextRadial from '@/components/inputs/ContextRadial.vue';

	const contextRadial = shallowRef<InstanceType<typeof ContextRadial>>(null!);
	const finished = ref(false);

	const nextFrame = () => new Promise(requestAnimationFrame);

	onMounted(async () => {
		const menu: HTMLElement = contextRadial.value.$el;
		const icons = Array.from(menu.querySelectorAll('img'));
		await Promise.allSettled(icons.map((icon) => icon.decode()));
		await Promise.allSettled(
			menu.getAnimations({ subtree: true }).map(({ finished }) => finished)
		);
		await nextFrame();
		await nextFrame();
		finished.value = true;
	});
</script>
