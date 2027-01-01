<template>
	<span
		v-if="remaining != null"
		class="MapDataCountdown__bar"
		:style="{ transform: `scaleX(${remaining})` }"
	/>
</template>

<style lang="scss">
	.MapDataCountdown__bar {
		position: absolute;
		inset: auto 0 0;
		height: 2px;
		background: var(--color-marking);
		transform-origin: 0 50%;
	}
</style>

<script setup lang="ts">
	import { useNow } from '@vueuse/core';
	import { computed } from 'vue';
	import { hexMap } from '@/lib/globals';

	const now = useNow({ interval: 1_000 });
	const remaining = computed(() => {
		const { lastPollAt, nextPollAt } = hexMap.value?.dataStatus ?? {};
		if (lastPollAt == null || nextPollAt == null) return undefined;
		const timeLeft = nextPollAt - now.value.getTime();
		return Math.min(Math.max(timeLeft / (nextPollAt - lastPollAt), 0), 1);
	});
</script>
