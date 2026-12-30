<template>
	<FoxSelect
		ref="selectElement"
		v-model="modelValue"
		enable-search
		:enable-clear="props.enableClear"
		:options="selectUnitOptions"
		:placeholder="props.placeholder"
	>
		<template #placeholder>{{ props.placeholder }}</template>
	</FoxSelect>
</template>

<script setup lang="ts">
	import { shallowRef } from 'vue';
	import FoxSelect from '@packages/frontend-libs/dist/inputs/FoxSelect.vue';
	import {
		useSelectUnitOptions,
		type Options as SelectUnitOptions,
	} from './index';

	const selectElement = shallowRef<InstanceType<typeof FoxSelect>>(null!);

	const modelValue = defineModel<string | undefined>('modelValue', {
		required: true,
	});

	const props = withDefaults(
		defineProps<{
			placeholder?: string;
			enableClear?: boolean;
			whiteList?: SelectUnitOptions['whiteList'];
			blackList?: SelectUnitOptions['blackList'];
		}>(),
		{
			placeholder: 'Select a unit',
			enableClear: true,
		}
	);

	const selectUnitOptions = useSelectUnitOptions({
		whiteList: props.whiteList,
		blackList: props.blackList,
	});

	const focus = () => selectElement.value?.focus();
	const blur = () => selectElement.value?.blur();

	defineExpose({
		selectElement,
		focus,
		blur,
	});
</script>
