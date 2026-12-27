<template>
	<label
		ref="containerElement"
		class="FoxText__container"
		@pointerdown.prevent="
			!inputElement?.matches(':focus-within')
				? ($event.stopPropagation(), inputElement?.focus())
				: undefined
		"
	>
		<span
			class="FoxText__icons FoxText__icons-before"
			v-if="$slots['icons-before']"
		>
			<slot name="icons-before" />
		</span>
		<input
			class="FoxText__input"
			type="text"
			ref="inputElement"
			:placeholder="props.placeholder"
			:readonly="props.readonly"
			:disabled="props.disabled"
			v-model="modelValue"
			@focus="inputElement?.select(); emit('focus')"
			@blur="emit('blur')"
			@pointerdown.stop
			@pointerup.stop.prevent
			v-bind="props.inputAttributes"
		/>
		<span
			class="FoxText__icons FoxText__icons-after"
			v-if="$slots['icons-after']"
		>
			<slot name="icons-after" />
		</span>
	</label>
</template>

<style lang="scss">
	@use '@/styles/constants' as constants;
	@use '@/styles/mixins/surface' as surface;

	.FoxText__container {
		display: flex;
		flex-direction: row;
		align-items: center;
		cursor: text;

		@include surface.field();

		&:hover {
			@include surface.field-hovered();
		}

		&:focus,
		&:focus-within {
			@include surface.field-focused();
		}
	}

	.FoxText__icons {
		display: flex;
		flex-direction: row;
		align-items: center;
		gap: 0.5em;

		&-before {
			margin-left: 0.5em;
		}
		&-after {
			margin-right: 0.5em;
		}

		> .pi {
			color: constants.$muted;
			font-size: 1.1em;
		}
	}

	.FoxText__input {
		background: transparent;
		color: inherit;
		font-family: inherit;
		font-variant-numeric: tabular-nums;
		padding: 0.35em 0.6em;
		margin: 0;
		border: none;
		outline: none;
		flex: 1;
		font-size: inherit;
	}
</style>

<script setup lang="ts">
	import { type InputHTMLAttributes, onMounted, shallowRef } from 'vue';

	const containerElement = shallowRef<HTMLLabelElement>(null!);
	const inputElement = shallowRef<HTMLInputElement>(null!);

	const modelValue = defineModel<string>('modelValue', { required: true });

	const props = defineProps<{
		autofocus?: boolean;
		placeholder?: string;
		readonly?: boolean;
		disabled?: boolean;
		inputAttributes?: Partial<InputHTMLAttributes>;
	}>();

	const focus = () => {
		inputElement.value.focus();
	};

	const blur = () => {
		inputElement.value.blur();
	};

	onMounted(() => {
		if (props.autofocus) {
			inputElement.value.focus();
		}
	});

	const emit = defineEmits<{
		(event: 'focus'): void;
		(event: 'blur'): void;
	}>();

	defineExpose({
		containerElement,
		inputElement,

		focus,
		blur,
	});
</script>
