import { HEX_SIZE } from '@packages/data/dist/artillery/map';
import { computed, type Ref } from 'vue';

// In metres of the map which fit into the shorter side of the screen
type Fade = { visibleFrom: number; hiddenUntil: number };
const PLACE_NAME_FADE: Fade = { visibleFrom: 750, hiddenUntil: 400 };
// Hidden until the whole range of 150mm and rocket artillery fits on the screen
const ZONE_FADE: Fade = { visibleFrom: 2000, hiddenUntil: 1250 };

export type ShouldRenderOptions = {
	width: Ref<number>;
	height: Ref<number>;
	zoom: Ref<number>;
};
export function useShouldRender(options: ShouldRenderOptions) {
	const drawHexLabels = computed(() => options.width.value / options.zoom.value > HEX_SIZE.width * 1.5 &&
		options.height.value / options.zoom.value > HEX_SIZE.height * 1.5);

	const drawRegionLabels = computed(() => options.width.value / options.zoom.value < HEX_SIZE.width * 1.5 ||
		options.height.value / options.zoom.value < HEX_SIZE.height * 1.5);

	const drawDocuments = computed(() => options.width.value / options.zoom.value < HEX_SIZE.width * 1.5 ||
		options.height.value / options.zoom.value < HEX_SIZE.height * 1.5);

	const drawIcons = computed(() => options.width.value / options.zoom.value < HEX_SIZE.width * 1.2 ||
		options.height.value / options.zoom.value < HEX_SIZE.height * 1.2);

	const drawMinorLabels = computed(() => options.width.value / options.zoom.value < HEX_SIZE.width * 0.5 ||
		options.height.value / options.zoom.value < HEX_SIZE.height * 0.5);

	const visibleMetres = computed(
		() =>
			Math.min(options.width.value, options.height.value) / options.zoom.value
	);
	const getOpacity = ({ visibleFrom, hiddenUntil }: Fade) => {
		const opacity =
			(visibleMetres.value - hiddenUntil) / (visibleFrom - hiddenUntil);
		return Math.min(Math.max(opacity, 0), 1);
	};
	const placeNameOpacity = computed(() => getOpacity(PLACE_NAME_FADE));
	const zoneOpacity = computed(() => getOpacity(ZONE_FADE));

	return {
		drawHexLabels,
		drawRegionLabels,
		drawDocuments,
		drawIcons,
		drawMinorLabels,
		placeNameOpacity,
		zoneOpacity,
	};
};