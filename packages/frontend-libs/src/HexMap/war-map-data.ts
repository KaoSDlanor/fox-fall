import { type Hex, KNOWN_MAP_NAMES } from '@packages/data/dist/hex-map';
import {
	getMapData,
	type Shard,
	type WarMapData,
} from '@packages/foxhole-api';
import { useIntervalFn } from '@vueuse/core';
import { type Ref, watch } from 'vue';

const OUTDATED_CHECK_INTERVAL = 5_000;

export type WarMapDataOptions = {
	shard: Ref<Shard | undefined>;
	hexes: Ref<Hex[]>;
	isDynamic: boolean;
	refreshInterval: number;
	mapData: Ref<Record<string, WarMapData>>;
};

/** Keeps the map data of the given hexes up to date by calling the war API directly. */
export function useWarMapData(options: WarMapDataOptions) {
	const { shard, hexes, isDynamic, refreshInterval, mapData } = options;
	const requestedAt = new Map<Hex, number>();

	const load = async (requestedShard: Shard, hex: Hex) => {
		requestedAt.set(hex, Date.now());
		const mapName = KNOWN_MAP_NAMES[hex];
		try {
			const newMapData = await getMapData(requestedShard, mapName, isDynamic);
			if (requestedShard !== shard.value) return;
			mapData.value[mapName] = newMapData;
		} catch (error) {
			console.error(error);
		}
	};

	const loadOutdated = () => {
		if (shard.value == null) return;
		for (const hex of hexes.value) {
			const age = Date.now() - (requestedAt.get(hex) ?? 0);
			if (age >= refreshInterval) load(shard.value, hex);
		}
	};

	watch(shard, () => {
		mapData.value = {};
		requestedAt.clear();
	});
	watch([shard, hexes], loadOutdated, { immediate: true });
	useIntervalFn(loadOutdated, OUTDATED_CHECK_INTERVAL);
}
