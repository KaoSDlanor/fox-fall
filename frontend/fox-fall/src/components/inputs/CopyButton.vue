<template>
	<PrimeButton
		severity="secondary"
		title="Copy"
		:disabled="props.text == null"
		@click="withHandlingAsync(copy)"
	>
		<i class="pi" :class="copied ? 'pi-check' : 'pi-copy'" />
	</PrimeButton>
</template>

<script setup lang="ts">
	import { refAutoReset } from '@vueuse/core';
	import PrimeButton from 'primevue/button';
	import { withHandlingAsync } from '@packages/frontend-libs/dist/error';

	const props = defineProps<{
		text?: string;
	}>();

	const emit = defineEmits<{
		(event: 'copied'): void;
	}>();

	const copied = refAutoReset(false, 1_000);

	const copy = async () => {
		if (props.text == null) return;
		await navigator.clipboard.writeText(props.text);
		copied.value = true;
		emit('copied');
	};
</script>
