import { ref, shallowRef } from 'vue';
import type HexMap from '@packages/frontend-libs/dist/HexMap/HexMap.vue';
import { runGlobal } from '@packages/frontend-libs/dist/scope';
import { useArtillery } from '@/mixins/artillery';
import { useServerConnection } from '@/mixins/server-connection';
import { useSyncedRoom } from '@/mixins/synced-room';
import { until } from '@vueuse/core';

const { artillery, hexMap, interfaceVisibility, serverConnection, syncedRoom } = runGlobal(() => {

	const artillery = useArtillery({
		onUnitUpdated: (unitId: string) => syncedRoom.updateUnit(unitId),
		onWindUpdated: () => syncedRoom.updateWind(),
	});

	const hexMap = shallowRef<InstanceType<typeof HexMap> | null>(null);

	const interfaceVisibility = ref({
		syncSettings: false,
		settings: false,
		firingSolutionWhenClosed: true,
	});

	const serverConnection = useServerConnection();
	const syncedRoom = useSyncedRoom(
		artillery.sharedState,
		serverConnection.webSocket
	);

	until(syncedRoom.isReady).toBe(true).then(() => artillery.resetViewport());

	return {
		artillery,
		hexMap,
		interfaceVisibility,
		serverConnection,
		syncedRoom,
	};
});

export { interfaceVisibility, artillery, hexMap, serverConnection, syncedRoom };
