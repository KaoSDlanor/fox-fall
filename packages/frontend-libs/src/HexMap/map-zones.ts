import { HEX_SIZE } from '@packages/data/dist/artillery/map';
import { Hex, KNOWN_MAP_NAMES } from '@packages/data/dist/hex-map';
import {
	MapIconType,
	TEAM_COLOR,
	type WarMapData,
} from '@packages/foxhole-api';
import { Delaunay } from 'd3-delaunay';
import { type Ref, watch } from 'vue';
import { createHexCanvas, traceHex } from './hex-shape';

const ZONE_ICON_TYPES = [
	MapIconType.RelicBase1,
	MapIconType.TownBase1,
	MapIconType.TownBase2,
	MapIconType.TownBase3,
];

export function useMapZones(
	dynamicMapData: Ref<Record<string, WarMapData>>,
	onChanged: () => unknown
) {
	const zones = new Map<Hex, ReturnType<typeof createHexCanvas>>();

	const drawZones = (hex: Hex, { mapItems }: WarMapData) => {
		const bases = mapItems.filter(({ iconType }) =>
			ZONE_ICON_TYPES.includes(iconType)
		);
		if (bases.length === 0) return;

		const voronoi = Delaunay.from(
			bases.map(({ x, y }): [number, number] => [
				x * HEX_SIZE.width,
				y * HEX_SIZE.height,
			])
		).voronoi([0, 0, HEX_SIZE.width, HEX_SIZE.height]);

		const zone =
			zones.get(hex) ?? createHexCanvas(HEX_SIZE.width, HEX_SIZE.height);
		const { context } = zone;
		context.clearRect(0, 0, HEX_SIZE.width, HEX_SIZE.height);

		context.strokeStyle = '#000000';
		context.lineWidth = 3;
		traceHex(context, HEX_SIZE.width, HEX_SIZE.height);
		context.stroke();

		for (const [index, { teamId }] of bases.entries()) {
			context.fillStyle = `hsla(from ${TEAM_COLOR[teamId].hex} h s 60% / 0.2)`;
			context.strokeStyle = 'rgba(0 0 0 / 0.3)';
			context.lineWidth = 2;
			context.beginPath();
			voronoi.renderCell(index, context);
			context.fill();
			context.stroke();
		}

		zones.set(hex, zone);
		onChanged();
	};

	for (const hex of Object.values(Hex)) {
		watch(
			() => dynamicMapData.value[KNOWN_MAP_NAMES[hex]],
			(mapData) => {
				if (mapData != null) drawZones(hex, mapData);
			},
			{ immediate: true }
		);
	}

	const getZoneImage = (hex: Hex) => zones.get(hex)?.canvas;

	return { getZoneImage };
}
