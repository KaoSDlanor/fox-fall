import { computed, ref } from 'vue';
import { WindDriftMode } from '@packages/data/dist/artillery/wind';
import { Shard } from '@packages/foxhole-api';
import { MapSource } from '@packages/frontend-libs/dist/assets/images/hex-maps';
import { isOverlay } from './is-overlay';

export enum UserMode {
	Basic = 'basic',
	Advanced = 'advanced',
}

export enum BackdropMode {
	None = 'none',
	Map = 'map',
	Grid = 'overlay',
}

export enum RangeFinderMode {
	None = 'none',
	Circular = 'circular',
	Detailed = 'detailed',
}

export enum SpreadMode {
	None = 'none',
	Circular = 'circular',
	Detailed = 'detailed',
}

export const settings = ref({
	lockPan: false,
	lockRotate: true,
	lockZoom: false,

	transparentOverlay: isOverlay.value,
	backdropMode: isOverlay.value ? BackdropMode.Grid : BackdropMode.Map,
	mapSource: MapSource.ImprovedMapModRustardKnightEdit,
	showMapIcons: true,
	showTerritories: true,
	showPlaceNames: true,
	shard: Shard.Able,
	userMode: UserMode.Advanced,
	rangeFinderMode: RangeFinderMode.Detailed,
	spreadMode: SpreadMode.Detailed,
	windDriftMode: WindDriftMode.Fixed,

	useNatoAlphabet: true,
	toggleButtonScale: 1,
	unitIconScale: 1,
	fontScale: 1,
	gridDashLength: 3,
	gridDashGap: 0,
	gridLineWidth: 1,
	firingArcOpacity: 0,
	screenshotOpacity: 1,
	showMinMaxSpread: true,
	showXYOffsets: false,
	sync: null as {
		serverAddress: string,
		code: string,
	} | null,
});

export const isTransparent = computed(
	() => isOverlay.value && settings.value.transparentOverlay
);

export function saveSettings() {
	localStorage.setItem('settings', JSON.stringify(settings.value));
};

export function loadSettings() {
	const savedSettings = localStorage.getItem('settings');
	if (savedSettings != null) {
		Object.assign(settings.value, JSON.parse(savedSettings));
		settings.value.lockRotate = true;
		settings.value.userMode = UserMode.Advanced;
	}
	console.log('settings loaded', JSON.parse(JSON.stringify(settings.value)));
};
loadSettings();
