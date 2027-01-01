import { toRadians } from '@packages/data/dist/artillery/angle';
import { HEX_SIZE } from '@packages/data/dist/artillery/map';
import { HEX_POSITIONS, KNOWN_MAP_NAMES } from '@packages/data/dist/hex-map';
import { MapIconInternal } from '@packages/data/dist/map-icons';
import {
	MapFlags,
	MapMarkerType,
	type WarMapData,
} from '@packages/foxhole-api';
import { computed, ref, type Ref, watch } from 'vue';
import type { MapSource } from '@/assets/images/hex-maps';
import type { Viewport } from '@/viewport/viewport';
import { useHexImages } from './hex-images';
import { type Context2D, traceHex } from './hex-shape';
import { useShouldRender } from './lod';
import { getZoneColor, useMapZones } from './map-zones';
import { type TeamIcon, useTeamIcons } from './team-icons';

const NEARBY_MARGIN = 0.25;
const HEX_OUTLINE_WIDTH = 2;
const MAX_HEX_LABEL_FONT_SIZE = 36;
const LABEL_OUTLINE_WIDTH = 4;
const ICON_SCALE = 1 / 1.5;

const HEXES = HEX_POSITIONS.flatMap((row, y) =>
	row.flatMap((hex, x) => {
		if (hex == null) return [];
		const rowOffset = y % 2 === 0 ? 0 : 0.75;
		return [
			{
				hex,
				x: ((x - Math.floor(row.length / 2)) * 1.5 + rowOffset) * HEX_SIZE.width,
				y: ((y - Math.floor(HEX_POSITIONS.length / 2)) * HEX_SIZE.height) / 2,
			},
		];
	})
);
type PlacedHex = (typeof HEXES)[number];

export type HexMapFilters = {
	map?: Ref<boolean>;
	mapZone?: Ref<boolean>;
	mapIcon?: Ref<boolean>;
	hexLabel?: Ref<boolean>;
	regionLabel?: Ref<boolean>;
	minorLabel?: Ref<boolean>;
};

export type HexMapData = {
	staticMapData: Ref<Record<string, WarMapData>>;
	dynamicMapData: Ref<Record<string, WarMapData>>;
};

export type HexMapOptions = {
	viewport: Ref<Viewport>;
	width: Ref<number>;
	height: Ref<number>;
	pixelRatio?: Ref<number>;
	mapSource: Ref<MapSource | undefined>;
	mapData?: HexMapData;
	filters?: HexMapFilters;
	labelFont?: Ref<string>;
	outlineHexes?: boolean;
	onRenderRequired: () => unknown;
};

/**
 * Draws the map onto canvases owned by the caller.
 * The backdrop and foreground are separate so that other things can be drawn between them.
 */
export function useHexMap(options: HexMapOptions) {
	const { viewport, width, height, filters, mapData } = options;
	const pixelRatio = computed(() => options.pixelRatio?.value ?? 1);
	const zoom = computed(() => viewport.value.resolvedZoom);

	const assetsVersion = ref(0);
	const onAssetsChanged = () => {
		assetsVersion.value++;
	};

	const {
		drawHexLabels,
		drawRegionLabels,
		drawIcons,
		drawMinorLabels,
		placeNameOpacity,
		zoneOpacity,
	} = useShouldRender({ width, height, zoom });

	const rotation = computed(() => {
		const angle = toRadians(viewport.value.rotation);
		return { cos: Math.cos(angle), sin: Math.sin(angle) };
	});
	const toScreen = (x: number, y: number) => {
		const { cos, sin } = rotation.value;
		const { position } = viewport.value;
		return {
			x: width.value / 2 + position.x + (x * cos - y * sin) * zoom.value,
			y: height.value / 2 + position.y + (x * sin + y * cos) * zoom.value,
		};
	};

	const hexesNearestFirst = computed(() => {
		const hexRadius = (HEX_SIZE.width / 2) * zoom.value;
		return HEXES.map((placedHex) => {
			const screenPosition = toScreen(placedHex.x, placedHex.y);
			const x = Math.abs(screenPosition.x - width.value / 2);
			const y = Math.abs(screenPosition.y - height.value / 2);
			const isWithin = (margin: number) =>
				x < width.value * (0.5 + margin) + hexRadius &&
				y < height.value * (0.5 + margin) + hexRadius;
			return {
				...placedHex,
				distance: Math.hypot(x, y),
				isVisible: isWithin(0),
				isNearby: isWithin(NEARBY_MARGIN),
			};
		}).sort((hexA, hexB) => hexA.distance - hexB.distance);
	});
	const visibleHexes = computed(() =>
		hexesNearestFirst.value.filter(({ isVisible }) => isVisible)
	);

	const { getHexImage } = useHexImages({
		mapSource: options.mapSource,
		hexPixelWidth: computed(
			() => HEX_SIZE.width * zoom.value * pixelRatio.value
		),
		hexesNearestFirst,
		onLoaded: onAssetsChanged,
	});
	const teamIcons = mapData && useTeamIcons(onAssetsChanged);
	const mapZones = mapData && useMapZones(mapData.dynamicMapData);
	watch(
		() =>
			[mapData?.staticMapData, mapData?.dynamicMapData].flatMap((data) =>
				Object.values(data?.value ?? {})
			),
		onAssetsChanged
	);

	const showIcons = computed(
		() => drawIcons.value && (filters?.mapIcon?.value ?? true)
	);
	const showZones = computed(
		() => zoneOpacity.value > 0 && (filters?.mapZone?.value ?? true)
	);
	const showRegionLabels = computed(
		() =>
			placeNameOpacity.value > 0 &&
			drawRegionLabels.value &&
			(filters?.regionLabel?.value ?? true)
	);
	const showMinorLabels = computed(
		() =>
			placeNameOpacity.value > 0 &&
			drawMinorLabels.value &&
			(filters?.minorLabel?.value ?? true)
	);

	const nearbyHexes = computed(() =>
		hexesNearestFirst.value
			.filter(({ isNearby }) => isNearby)
			.map(({ hex }) => hex)
	);
	const hexesUsingDynamicData = computed(() =>
		showIcons.value || showZones.value ? nearbyHexes.value : []
	);
	// Loaded at any zoom, so that zooming in does not have to wait for the labels
	const hexesUsingStaticData = computed(() =>
		(filters?.regionLabel?.value ?? true) ||
		(filters?.minorLabel?.value ?? true)
			? nearbyHexes.value
			: []
	);

	const moveTo = (context: Context2D, x: number, y: number) => {
		const ratio = pixelRatio.value;
		context.setTransform(ratio, 0, 0, ratio, x * ratio, y * ratio);
	};

	const moveToHex = (context: Context2D, { x, y }: PlacedHex) => {
		const { cos, sin } = rotation.value;
		const center = toScreen(x, y);
		moveTo(context, center.x, center.y);
		context.transform(cos, sin, -sin, cos, 0, 0);
		context.scale(zoom.value, zoom.value);
		context.translate(-HEX_SIZE.width / 2, -HEX_SIZE.height / 2);
	};

	const drawHex = (context: Context2D, placedHex: PlacedHex) => {
		const image = getHexImage(placedHex.hex);
		if (image == null) return;
		context.save();
		moveToHex(context, placedHex);
		traceHex(context, HEX_SIZE.width, HEX_SIZE.height);
		context.clip();
		context.drawImage(image, 0, 0, HEX_SIZE.width, HEX_SIZE.height);
		if (options.outlineHexes) {
			// The outer half of the line gets clipped
			context.lineWidth = HEX_OUTLINE_WIDTH * 2;
			context.stroke();
		}
		context.restore();
	};

	const drawHexZones = (context: Context2D, placedHex: PlacedHex) => {
		const zones = mapZones?.getZones(placedHex.hex) ?? [];
		if (zones.length === 0) return;
		context.save();
		moveToHex(context, placedHex);
		traceHex(context, HEX_SIZE.width, HEX_SIZE.height);
		context.clip();
		context.strokeStyle = 'black';
		context.lineWidth = 3;
		context.stroke();

		context.strokeStyle = 'rgba(0 0 0 / 0.3)';
		context.lineWidth = 2;
		for (const { path, team } of zones) {
			context.fillStyle = getZoneColor(team);
			context.fill(path);
			context.stroke(path);
		}
		context.restore();
	};

	const getItemPosition = (
		placedHex: PlacedHex,
		{ x, y }: { x: number; y: number }
	) =>
		toScreen(
			placedHex.x + (x - 0.5) * HEX_SIZE.width,
			placedHex.y + (y - 0.5) * HEX_SIZE.height
		);

	const drawIcon = (
		context: Context2D,
		position: { x: number; y: number },
		icon: HTMLCanvasElement,
		scale: number
	) => {
		moveTo(context, position.x, position.y);
		const iconWidth = icon.width * scale;
		const iconHeight = icon.height * scale;
		context.drawImage(
			icon,
			-iconWidth / 2,
			-iconHeight / 2,
			iconWidth,
			iconHeight
		);
	};

	const drawText = (
		context: Context2D,
		position: { x: number; y: number },
		text: string,
		fontSize: number,
		outlineWidth = LABEL_OUTLINE_WIDTH
	) => {
		moveTo(context, position.x, position.y);
		context.font = `bold ${fontSize}px ${options.labelFont?.value ?? 'sans-serif'}`;
		context.textAlign = 'center';
		context.textBaseline = 'middle';
		context.lineJoin = 'round';
		context.lineWidth = outlineWidth;
		context.strokeStyle = 'black';
		context.fillStyle = 'white';
		context.strokeText(text, 0, 0);
		context.fillText(text, 0, 0);
	};

	const drawMapIcons = (context: Context2D) => {
		for (const placedHex of visibleHexes.value) {
			const { mapItems = [] } =
				mapData?.dynamicMapData.value[KNOWN_MAP_NAMES[placedHex.hex]] ?? {};
			for (const mapItem of mapItems) {
				const getIcon = (icon: TeamIcon) =>
					teamIcons?.getTeamIcon(icon, mapItem.teamId);
				const icon = getIcon(mapItem.iconType);
				if (icon == null) continue;
				const position = getItemPosition(placedHex, mapItem);

				const victoryOutline = getIcon(MapIconInternal.VictoryOutline);
				if (mapItem.flags & MapFlags.IsVictoryBase && victoryOutline) {
					drawIcon(context, position, victoryOutline, 1);
				}

				const scorchedTown = getIcon(MapIconInternal.ScorchedTown);
				if (mapItem.flags & MapFlags.IsScorched && scorchedTown) {
					drawIcon(context, position, scorchedTown, 1);
				} else {
					drawIcon(context, position, icon, ICON_SCALE);
				}
			}
		}
	};

	const drawMapLabels = (
		context: Context2D,
		markerType: MapMarkerType,
		fontSize: number
	) => {
		for (const placedHex of visibleHexes.value) {
			const { mapTextItems = [] } =
				mapData?.staticMapData.value[KNOWN_MAP_NAMES[placedHex.hex]] ?? {};
			for (const textItem of mapTextItems) {
				if (textItem.mapMarkerType !== markerType) continue;
				drawText(
					context,
					getItemPosition(placedHex, textItem),
					textItem.text,
					fontSize
				);
			}
		}
	};

	const drawBackdrop = (context: Context2D) => {
		if (!(filters?.map?.value ?? true)) return;
		context.save();
		context.imageSmoothingQuality = 'medium';
		for (const placedHex of visibleHexes.value) {
			drawHex(context, placedHex);
		}
		context.restore();
	};

	const drawForeground = (context: Context2D) => {
		const hexFontSize = Math.min(MAX_HEX_LABEL_FONT_SIZE, 200 * zoom.value);
		const regionFontSize = hexFontSize / 1.5;
		const minorFontSize = regionFontSize / 1.5;

		context.save();
		if (showIcons.value) drawMapIcons(context);

		context.globalAlpha = zoneOpacity.value;
		if (showZones.value) {
			for (const placedHex of visibleHexes.value) {
				drawHexZones(context, placedHex);
			}
		}
		context.globalAlpha = placeNameOpacity.value;
		if (showMinorLabels.value) {
			drawMapLabels(context, MapMarkerType.Minor, minorFontSize);
		}
		if (showRegionLabels.value) {
			drawMapLabels(context, MapMarkerType.Region, regionFontSize);
		}
		context.globalAlpha = 1;

		if (drawHexLabels.value && (filters?.hexLabel?.value ?? true)) {
			const outlineWidth =
				(LABEL_OUTLINE_WIDTH * hexFontSize) / MAX_HEX_LABEL_FONT_SIZE;
			for (const { hex, x, y } of visibleHexes.value) {
				drawText(context, toScreen(x, y), hex, hexFontSize, outlineWidth);
			}
		}
		context.restore();
	};

	watch(
		() => [
			viewport.value.position.x,
			viewport.value.position.y,
			viewport.value.rotation,
			zoom.value,
			width.value,
			height.value,
			pixelRatio.value,
			options.labelFont?.value,
			assetsVersion.value,
			...Object.values(filters ?? {}).map((filter) => filter?.value),
		],
		() => options.onRenderRequired(),
		{ flush: 'post' }
	);

	return {
		drawBackdrop,
		drawForeground,
		hexesUsingDynamicData,
		hexesUsingStaticData,
	};
}
