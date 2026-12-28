<template>
	<div
		class="HexMap__outer"
		:style="{
			'--hex-size': `${HEX_SIZE.width}px`,
			'--viewport-rotation': `${viewport.rotation}deg`,
			'--hex-label-scale': labelScale,
		}"
	>
		<div class="HexMap__container">
			<div
				class="HexMap__row"
				:class="{
					'HexMap__row--even': y % 2 === 0,
					'HexMap__row--odd': y % 2 !== 0,
				}"
				v-for="(row, y) in HEX_POSITIONS"
				:key="y"
			>
				<div
					class="HexMap__hex"
					:class="{ 'HexMap__hex--blank': !hex }"
					v-for="(hex, x) in row"
					:key="x"
				>
					<img class="HexMap__hex-image" v-if="hex && hexImages" :src="hexImages[hex]" />
					<div
						class="HexMap__hex-label"
						v-show="showLabels"
					>
						{{ hex }}
					</div>
					<slot v-if="hex" name="hex" :hex="hex" :x="x" :y="y" />
				</div>
			</div>
			<div class="HexMap__row"></div>
		</div>
	</div>
</template>

<style lang="scss">
	.HexMap__outer {
		display: grid;
		pointer-events: none;
	}

	.HexMap__container {
		display: grid;
		grid-template-columns: max-content;
		grid-auto-rows: max-content;
		grid-auto-flow: row;

		transform-origin: 50% 50%;
		transform-box: fill-box;
		transform: translate(-50%, -50%);
	}

	.HexMap__row {
		display: grid;
		grid-template-rows: max-content;
		grid-auto-columns: max-content;
		grid-auto-flow: column;
		gap: calc(var(--hex-size) / 2);
		height: calc(var(--hex-size) * 0.866 / 2);
	}

	.HexMap__row--odd {
		transform: translateX(calc(var(--hex-size) * 0.75));
	}

	.HexMap__hex {
		position: relative;
		width: var(--hex-size);
		height: calc(var(--hex-size) * 0.866);
		flex: 0 0 auto;
		overflow: hidden;
	}

	.HexMap__hex--blank {
		visibility: hidden;
	}

	.HexMap__hex-image {
		position: absolute;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
		filter: url(#outline-black-inset);
	}

	.HexMap__hex-label {
		position: absolute;
		top: 50%;
		left: 50%;
		transform-origin: 50% 50%;
		transform: translate(-50%, -50%) rotate(calc(var(--viewport-rotation) * -1))
			scale(var(--hex-label-scale));
		text-align: center;
		white-space: nowrap;
		font-size: 36px;
		font-weight: bold;
		color: #fff;
		-webkit-text-stroke: 4px black;
		paint-order: stroke fill;
	}
</style>

<script setup lang="ts">
	import { HEX_SIZE } from '@packages/data/dist/artillery/map';
	import { computed, shallowRef, watch } from "vue";
	import {
		HEX_MAPS,
		MapSource,
		SMALL_HEX_MAPS,
		SMALL_HEX_MAP_WIDTH,
	} from "@/assets/images/hex-maps";
	import { Hex, HEX_POSITIONS } from "@packages/data/dist/hex-map";
	import { injectViewport } from '@/viewport/viewport';

	const MIN_VISIBLE_HEXES_FOR_LABELS = 1.5;
	const LARGEST_LABEL_SCALE_FITTING_HEX = 5.5;
	const MAX_SMALL_IMAGE_STRETCH = 1.25;

	const viewport = injectViewport();

	const showLabels = computed(() => {
		const { viewportSize, resolvedZoom } = viewport.value;
		const visibleHexes = Math.min(
			viewportSize.x / (HEX_SIZE.width * resolvedZoom),
			viewportSize.y / (HEX_SIZE.height * resolvedZoom)
		);
		return visibleHexes > MIN_VISIBLE_HEXES_FOR_LABELS;
	});
	const labelScale = computed(() =>
		Math.min(1 / viewport.value.resolvedZoom, LARGEST_LABEL_SCALE_FITTING_HEX)
	);

	const props = defineProps<{
			mapSource?: MapSource;
		}>();

	type HexImages = Record<Hex, string>;
	const hexAssets = shallowRef<{ full: HexImages; small: HexImages } | null>(null);

	watch(() => props.mapSource, async (newMapSource) => {
		const [full, small] = await Promise.all([
			(newMapSource && HEX_MAPS[newMapSource] || HEX_MAPS[MapSource.Vanilla])(),
			(newMapSource && SMALL_HEX_MAPS[newMapSource] || SMALL_HEX_MAPS[MapSource.Vanilla])(),
		]);
		if (newMapSource === props.mapSource) {
			hexAssets.value = { full, small };
		}
	}, { immediate: true });

	const useSmallImages = computed(() => {
		const hexScreenWidth =
			HEX_SIZE.width * viewport.value.resolvedZoom * window.devicePixelRatio;
		return hexScreenWidth <= SMALL_HEX_MAP_WIDTH * MAX_SMALL_IMAGE_STRETCH;
	});
	const hexImages = computed(() =>
		useSmallImages.value ? hexAssets.value?.small : hexAssets.value?.full
	);
</script>
