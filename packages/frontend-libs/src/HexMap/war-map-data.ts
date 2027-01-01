import { type Hex, KNOWN_MAP_NAMES } from '@packages/data/dist/hex-map';
import {
	getMapData,
	type Shard,
	type WarMapData,
} from '@packages/foxhole-api';
import { useIntervalFn } from '@vueuse/core';
import { computed, ref, type Ref, shallowReactive, watch } from 'vue';

const POLL_CHECK_INTERVAL = 1_000;

type HexRequest = {
	state: 'loading' | 'loaded' | 'failed';
	finishedAt?: number;
	updatedAt?: number;
};

export type WarMapDataOptions = {
	shard: Ref<Shard | undefined>;
	hexes: Ref<Hex[]>;
	isDynamic: boolean;
	pollInterval: number;
	mapData: Ref<Record<string, WarMapData>>;
};

/**
 * Keeps the map data of the given hexes up to date by calling the war API directly.
 * All of them are polled at the same time, hexes which are added in between are loaded immediately.
 */
export function useWarMapData(options: WarMapDataOptions) {
	const { shard, hexes, isDynamic, pollInterval, mapData } = options;
	const requests = shallowReactive(new Map<Hex, HexRequest>());
	const lastPollAt = ref(0);
	const nextPollAt = computed(() => lastPollAt.value + pollInterval);

	const load = async (requestedShard: Shard, hex: Hex) => {
		const updatedAt = requests.get(hex)?.updatedAt;
		const request: HexRequest = { state: 'loading', updatedAt };
		requests.set(hex, request);
		const isOutdated = () => requests.get(hex) !== request;

		const mapName = KNOWN_MAP_NAMES[hex];
		try {
			const newMapData = await getMapData(requestedShard, mapName, isDynamic);
			if (isOutdated()) return;
			mapData.value[mapName] = newMapData;
			const now = Date.now();
			requests.set(hex, { state: 'loaded', finishedAt: now, updatedAt: now });
		} catch (error) {
			console.error(error);
			if (isOutdated()) return;
			requests.set(hex, { state: 'failed', finishedAt: Date.now(), updatedAt });
		}
	};

	const loadMissedHexes = () => {
		if (shard.value == null) return;
		for (const hex of hexes.value) {
			const { state, finishedAt = 0 } = requests.get(hex) ?? {};
			if (state === 'loading' || finishedAt >= lastPollAt.value) continue;
			load(shard.value, hex);
		}
	};
	const poll = () => {
		lastPollAt.value = Date.now();
		loadMissedHexes();
	};
	const update = () => {
		if (hexes.value.length === 0) return;
		if (Date.now() >= nextPollAt.value) poll();
		else loadMissedHexes();
	};

	watch(shard, () => {
		mapData.value = {};
		requests.clear();
		lastPollAt.value = 0;
	});
	watch([shard, hexes], update, { immediate: true });
	useIntervalFn(update, POLL_CHECK_INTERVAL);

	const currentRequests = computed(() =>
		hexes.value.flatMap((hex) => requests.get(hex) ?? [])
	);

	return { currentRequests, lastPollAt, nextPollAt, poll };
}

export type WarMapDataStatus = {
	state: 'unused' | HexRequest['state'];
	updatedAt?: number;
	lastPollAt?: number;
	nextPollAt?: number;
};

export function getWarMapDataStatus(
	sources: ReturnType<typeof useWarMapData>[]
): WarMapDataStatus {
	const usedSources = sources.filter(
		({ currentRequests }) => currentRequests.value.length > 0
	);
	const requests = usedSources.flatMap(
		({ currentRequests }) => currentRequests.value
	);
	const hasState = (state: HexRequest['state']) =>
		requests.some((request) => request.state === state);
	const updateTimes = requests.flatMap(({ updatedAt }) => updatedAt ?? []);
	const [nextSource] = usedSources.sort(
		(sourceA, sourceB) => sourceA.nextPollAt.value - sourceB.nextPollAt.value
	);
	return {
		state:
			(['loading', 'failed', 'loaded'] as const).find(hasState) ?? 'unused',
		updatedAt: updateTimes.length > 0 ? Math.max(...updateTimes) : undefined,
		lastPollAt: nextSource?.lastPollAt.value,
		nextPollAt: nextSource?.nextPollAt.value,
	};
}
