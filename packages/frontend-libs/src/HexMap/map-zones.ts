import { HEX_SIZE } from '@packages/data/dist/artillery/map';
import { Hex, KNOWN_MAP_NAMES } from '@packages/data/dist/hex-map';
import {
	MapIconType,
	Team,
	TEAM_COLOR,
	type WarMapData,
} from '@packages/foxhole-api';
import { Delaunay } from 'd3-delaunay';
import { computed, type ComputedRef, type Ref } from 'vue';

const ZONE_ICON_TYPES = [
	MapIconType.RelicBase1,
	MapIconType.TownBase1,
	MapIconType.TownBase2,
	MapIconType.TownBase3,
];

export type MapZone = {
	path: Path2D;
	team: Team;
};

export function getZoneColor(team: Team) {
	return `hsla(from ${TEAM_COLOR[team].hex} h s 60% / 0.2)`;
}

function createZones({ mapItems }: WarMapData): MapZone[] {
	const bases = mapItems.filter(({ iconType }) =>
		ZONE_ICON_TYPES.includes(iconType)
	);
	if (bases.length === 0) return [];

	const voronoi = Delaunay.from(
		bases.map(({ x, y }): [number, number] => [
			x * HEX_SIZE.width,
			y * HEX_SIZE.height,
		])
	).voronoi([0, 0, HEX_SIZE.width, HEX_SIZE.height]);

	return bases.map(({ teamId }, index) => ({
		path: new Path2D(voronoi.renderCell(index)),
		team: teamId,
	}));
}

export function useMapZones(dynamicMapData: Ref<Record<string, WarMapData>>) {
	const zonesByHex = {} as Record<Hex, ComputedRef<MapZone[]>>;
	for (const hex of Object.values(Hex)) {
		zonesByHex[hex] = computed(() => {
			const mapData = dynamicMapData.value[KNOWN_MAP_NAMES[hex]];
			return mapData == null ? [] : createZones(mapData);
		});
	}

	const getZones = (hex: Hex) => zonesByHex[hex].value;

	return { getZones };
}
