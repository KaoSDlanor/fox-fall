import type { Hex } from '@packages/data/dist/hex-map';
import { computed, onScopeDispose, type Ref, shallowRef, watch } from 'vue';
import {
	HEX_MAPS,
	MapSource,
	SMALL_HEX_MAP_WIDTH,
	SMALL_HEX_MAPS,
} from '@/assets/images/hex-maps';

type ImageSize = 'small' | 'full';

const MAX_SMALL_IMAGE_STRETCH = 1.25;
const PRELOAD_FULL_IMAGES_FROM = 0.75;
const MAX_PRELOADED_FULL_IMAGES = 16;
const MAX_PARALLEL_LOADS: Record<ImageSize, number> = { small: 3, full: 1 };

export type HexInView = {
	hex: Hex;
	isVisible: boolean;
	isNearby: boolean;
};

async function loadImage(url: string) {
	const image = new Image();
	image.src = url;
	await new Promise((resolve, reject) => {
		image.onload = resolve;
		image.onerror = () => reject(new Error(`Failed to load ${url}`));
	});
	// Decodes off the main thread. If the browser refuses because of too many images at once, drawing it does so instead.
	await image.decode().catch(() => {});
	return image;
}

export type HexImagesOptions = {
	mapSource: Ref<MapSource | undefined>;
	hexPixelWidth: Ref<number>;
	hexesNearestFirst: Ref<HexInView[]>;
	onLoaded: () => unknown;
};
export function useHexImages(options: HexImagesOptions) {
	const urls = shallowRef<Record<ImageSize, Record<Hex, string>> | null>(null);
	const images = {
		small: new Map<Hex, ImageBitmap>(),
		full: new Map<Hex, HTMLImageElement>(),
	};
	let isDisposed = false;
	const loadingUrls = {
		small: new Set<string>(),
		full: new Set<string>(),
	};
	const failedUrls = new Set<string>();

	const smallImageStretch = computed(
		() => options.hexPixelWidth.value / SMALL_HEX_MAP_WIDTH
	);
	const needsFullImages = computed(
		() => smallImageStretch.value > MAX_SMALL_IMAGE_STRETCH
	);
	const canPreloadFullImages = computed(
		() =>
			smallImageStretch.value >
			MAX_SMALL_IMAGE_STRETCH * PRELOAD_FULL_IMAGES_FROM
	);

	const wantedFullHexes = computed(() =>
		options.hexesNearestFirst.value
			.filter(
				({ isVisible, isNearby }, index) =>
					(needsFullImages.value && isVisible) ||
					(canPreloadFullImages.value &&
						isNearby &&
						index < MAX_PRELOADED_FULL_IMAGES)
			)
			.map(({ hex }) => hex)
	);

	const getNextImage = () => {
		if (urls.value == null) return undefined;
		const hexes = options.hexesNearestFirst.value;
		const wantedImages: [ImageSize, Hex[]][] = [
			['small', hexes.filter((hex) => hex.isVisible).map(({ hex }) => hex)],
			['full', wantedFullHexes.value],
			['small', hexes.map(({ hex }) => hex)],
		];
		for (const [size, wantedHexes] of wantedImages) {
			if (loadingUrls[size].size >= MAX_PARALLEL_LOADS[size]) continue;
			for (const hex of wantedHexes) {
				const url = urls.value[size][hex];
				if (images[size].has(hex)) continue;
				if (loadingUrls[size].has(url) || failedUrls.has(url)) continue;
				return { size, hex, url };
			}
		}
	};

	const load = async (size: ImageSize, hex: Hex, url: string) => {
		loadingUrls[size].add(url);
		try {
			const image = await loadImage(url);
			const isOutdated = () => urls.value?.[size][hex] !== url;
			if (isOutdated()) return;
			if (size === 'full') {
				images.full.set(hex, image);
			} else {
				// Bitmaps stay decoded, so zooming out does not have to decode the whole map at once
				const bitmap = await createImageBitmap(image);
				if (isOutdated()) return;
				images.small.set(hex, bitmap);
			}
			options.onLoaded();
		} catch (error) {
			failedUrls.add(url);
			console.error(error);
		} finally {
			loadingUrls[size].delete(url);
			loadImages();
		}
	};

	const loadImages = () => {
		let next = getNextImage();
		while (next != null) {
			load(next.size, next.hex, next.url);
			next = getNextImage();
		}
	};

	watch(
		options.mapSource,
		async (mapSource) => {
			const source =
				mapSource != null && mapSource in HEX_MAPS
					? mapSource
					: MapSource.Vanilla;
			const [full, small] = await Promise.all([
				HEX_MAPS[source](),
				SMALL_HEX_MAPS[source](),
			]);
			if (isDisposed || mapSource !== options.mapSource.value) return;
			images.small.clear();
			images.full.clear();
			failedUrls.clear();
			urls.value = { full, small };
			loadImages();
		},
		{ immediate: true }
	);

	watch(wantedFullHexes, loadImages);

	onScopeDispose(() => {
		isDisposed = true;
		urls.value = null;
	});

	const getHexImage = (hex: Hex) => {
		const small = images.small.get(hex);
		const full = images.full.get(hex);
		return needsFullImages.value ? (full ?? small) : (small ?? full);
	};

	return { getHexImage };
}
