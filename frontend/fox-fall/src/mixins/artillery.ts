import {
	computed,
	getCurrentScope,
	nextTick,
	type Ref,
	ref,
	watch,
	watchEffect,
} from 'vue';
import { useScopePerKey } from '@kaosdlanor/vue-reactivity';
import { useEventListener, until } from '@vueuse/core';
import { type Unit, UnitType } from '@packages/data/dist/artillery/unit';
import { Vector } from '@packages/data/dist/artillery/vector';
import {
	applyWind,
	compensateForWind,
	getWindDrift,
	isWindTooStrong,
	measureWind,
	NO_WIND_DRIFT,
} from '@packages/data/dist/artillery/wind';
import { KeyboardCommand } from '@packages/data/dist/keyboard-config';
import { withHandlingAsync } from '@packages/frontend-libs/dist/error';
import { Viewport } from '@packages/frontend-libs/dist/viewport/viewport';
import { formatWind } from '@/lib/format';
import { settings } from '@/lib/settings';
import { sharedState } from '@/lib/shared-state';
import {
	createUnit,
	getUnitResolvedVector,
	getUnitSpecs,
	setUnitResolvedVector,
} from '@/lib/unit';
import { usePrimaryUnitsByType } from './focused-units';
import { useViewportControl } from './viewport-control';
import { useUnitSet } from './unit-group';

const SIGNIFICANT_WIND_CHANGE_IN_TIERS = 2;

type ArtilleryOptions = {
	containerElement?: Ref<HTMLElement | null>;
	onUnitUpdated?: (unitId: string) => unknown;
	onWindUpdated?: () => unknown;
};
export function useArtillery(options: ArtilleryOptions = {}) {
	const currentScope = getCurrentScope();
	if (currentScope == null) {
		throw new Error('useArtillery must be used within a Vue effect scope');
	}

	const overlayOpen = ref(false);
	const mouseActive = ref(false);
	const cursor = ref(Vector.fromCartesianVector({ x: 0, y: 0 }));
	const unitSelector = ref<{
		selectUnit: (unitId?: string | null) => unknown;
		prompt?: string;
	} | null>(null);
	const selectedUnit = ref<Unit['id'] | null>(null);
	watch(
		() =>
			selectedUnit.value != null
				? sharedState.currentState.value.unitMap[selectedUnit.value]
				: null,
		(unit, prevUnit) => {
			if (unit == null && selectedUnit.value != null) {
				selectedUnit.value = prevUnit?.parentId ?? null;
			}
		},
		{
			immediate: true,
			flush: 'sync',
		}
	);
	const pinnedUnits = useUnitSet();
	const highlightedUnits = useUnitSet();
	const draggingUnits = useUnitSet();

	const containerElement = options.containerElement ?? ref(null);
	const viewport = ref(
		new Viewport(
			Vector.fromCartesianVector({
				x: 0,
				y: 0,
			}),
			0,
			1
		)
	);

	viewport.value.panTo(Vector.fromCartesianVector({ x: 0, y: 0 }));

	const viewportControl = useViewportControl({
		containerElement,
		viewport,
	});

	const addUnit = (
		type: UnitType,
		event?: PointerEvent,
		vector?: Ref<Vector>,
		parentUnitId?: string,
		specs?: Pick<Unit, 'ammunition' | 'platform' | 'spottingType' | 'targetId'>
	) => {
		if (vector == null) {
			vector = ref(
				Vector.fromAngularVector({
					azimuth: 0,
					distance: 42,
				})
			);
			if (parentUnitId == null) {
				vector.value = viewport.value.toWorldPosition(Vector.zero());
			}
		}

		const parentUnit = parentUnitId
			? sharedState.currentState.value.unitMap[parentUnitId]
			: undefined;
		const newUnit = createUnit(type, vector, parentUnitId, specs);

		if (event) {
			newUnit.value.vector = viewport.value.toWorldPosition(
				Vector.fromCartesianVector({
					x: event.clientX,
					y: event.clientY,
				})
			).angularVector;
			if (parentUnit) {
				newUnit.value.vector = Vector.fromAngularVector(
					newUnit.value.vector
				).addVector(
					getUnitResolvedVector(
						sharedState.currentState.value.unitMap,
						parentUnit.id
					).scale(-1)
				).angularVector;
			}
		}

		sharedState.currentState.value.unitMap[newUnit.value.id] = newUnit.value;
		selectedUnit.value = newUnit.value.id;
		options.onUnitUpdated?.(newUnit.value.id);

		return newUnit;
	};

	const removeUnit = (unitId: string) => {
		const unit = sharedState.currentState.value.unitMap[unitId];
		if (unit == null) return;

		if (selectedUnit.value === unitId && unit.selectUnitOnDeletion != null) {
			selectedUnit.value = unit.selectUnitOnDeletion;
		} else if (selectedUnit.value === unitId && unit.parentId != null) {
			selectedUnit.value = unit.parentId;
		}
		if (pinnedUnits.value.has(unitId)) {
			pinnedUnits.value.delete(unitId);
		}
		if (highlightedUnits.value.has(unitId)) {
			highlightedUnits.value.delete(unitId);
		}
		if (draggingUnits.value.has(unitId)) {
			draggingUnits.value.delete(unitId);
		}

		for (const otherUnit of Object.values(
			sharedState.currentState.value.unitMap
		)) {
			if (otherUnit.parentId === unitId) {
				if (selectedUnit.value === unitId) {
					selectedUnit.value = otherUnit.id;
				}
				setUnitSource(otherUnit.id, unit.parentId);
			}
			if (otherUnit.selectUnitOnDeletion === unitId) {
				delete otherUnit.selectUnitOnDeletion;
			}
		}
		if (selectedUnit.value === unitId) {
			selectedUnit.value = null;
		}
		delete sharedState.currentState.value.unitMap[unitId];
		options.onUnitUpdated?.(unitId);
	};

	const setUnitSource = (unitId: string, newParentId?: string) => {
		const unit = sharedState.currentState.value.unitMap[unitId];
		if (unit == null) return;

		let currentlyCheckingParent = newParentId;
		while (currentlyCheckingParent != null) {
			if (currentlyCheckingParent === unitId) {
				setUnitSource(newParentId!, undefined);
			}
			currentlyCheckingParent =
				sharedState.currentState.value.unitMap[currentlyCheckingParent]
					?.parentId;
		}

		unit.vector = getUnitResolvedVector(
			sharedState.currentState.value.unitMap,
			unitId
		).angularVector;
		if (newParentId != null) {
			unit.vector = Vector.fromAngularVector(unit.vector).addVector(
				getUnitResolvedVector(
					sharedState.currentState.value.unitMap,
					newParentId
				).scale(-1)
			).angularVector;
		}
		unit.canDrag = newParentId == null;
		unit.parentId = newParentId;
		options.onUnitUpdated?.(unitId);
	};

	const getUnitWindDrift = (unitId: string) => {
		const specs = getUnitSpecs(sharedState.currentState.value.unitMap, unitId);
		if (specs == null) return NO_WIND_DRIFT;
		return getWindDrift(
			Vector.fromAngularVector(sharedState.currentState.value.wind),
			specs,
			settings.value.windDriftMode
		);
	};

	const getFiringVector = (artilleryId: string, targetId: string) => {
		const selectedArtilleryUnit =
			sharedState.currentState.value.unitMap[artilleryId];
		const selectedTargetUnit = sharedState.currentState.value.unitMap[targetId];

		if (selectedArtilleryUnit == null || selectedTargetUnit == null)
			return undefined;

		const resolvedArtillery = getUnitResolvedVector(
			sharedState.currentState.value.unitMap,
			selectedArtilleryUnit.id
		);
		const resolvedTarget = getUnitResolvedVector(
			sharedState.currentState.value.unitMap,
			selectedTargetUnit.id
		);
		return compensateForWind(
			resolvedArtillery.getRelativeOffset(resolvedTarget),
			getUnitWindDrift(selectedArtilleryUnit.id)
		);
	};

	const editUnit = async (unitId: string) => {
		selectedUnit.value = unitId;
		await nextTick();
		const visibleInput = document.querySelector(
			`.UnitSettings__dialog[aria-unit-id="${unitId}"] .DistanceInput__container input`
		) as HTMLInputElement | null;
		if (visibleInput != null) {
			visibleInput.select();
			window.electronApi?.focusOverlay();
		}

		return currentScope.run(() => {
			return until(computed(() => selectedUnit.value !== unitId)).toBe(true);
		});
	};

	const calibrateWind = async () => {
		assertCanEditWind();

		const existingLandingZone = Object.keys(
			sharedState.currentState.value.unitMap
		).find(
			(unitId) =>
				sharedState.currentState.value.unitMap[unitId].type ===
				UnitType.LandingZone
		);
		if (existingLandingZone != null) {
			return editUnit(existingLandingZone);
		}

		const availableUnits = Object.keys(
			sharedState.currentState.value.unitMap
		).filter(
			(unitId) =>
				sharedState.currentState.value.unitMap[unitId].type ===
					UnitType.Target &&
				sharedState.currentState.value.unitMap[unitId].parentId != null
		);
		if (
			selectedUnit.value != null &&
			sharedState.currentState.value.unitMap[selectedUnit.value]?.type ===
				UnitType.Target &&
			sharedState.currentState.value.unitMap[selectedUnit.value].parentId !=
				null
		) {
			availableUnits.unshift(selectedUnit.value);
		} else if (selectedUnit.value != null) {
			availableUnits.push(selectedUnit.value);
		}

		let baseUnit = availableUnits[0];
		if (baseUnit == null) {
			throw new Error('No available target unit found');
		}
		const originalBaseUnit = baseUnit;
		if (
			baseUnit != null &&
			sharedState.currentState.value.unitMap[baseUnit] != null &&
			sharedState.currentState.value.unitMap[baseUnit].type ===
				UnitType.Target &&
			sharedState.currentState.value.unitMap[baseUnit].parentId != null
		) {
			baseUnit = sharedState.currentState.value.unitMap[baseUnit].parentId!;
		}

		const newUnit = addUnit(
			UnitType.LandingZone,
			undefined,
			undefined,
			baseUnit
		);
		// TODO : move selectUnitOnDeletion to a map outside of the shared state
		newUnit.value.selectUnitOnDeletion = originalBaseUnit ?? baseUnit;
		await editUnit(newUnit.value.id);
		removeUnit(newUnit.value.id);
	};

	const editTarget = async () => {
		const targets = Object.keys(sharedState.currentState.value.unitMap)
			.filter(
				(unitId) =>
					sharedState.currentState.value.unitMap[unitId].type ===
						UnitType.Target &&
					sharedState.currentState.value.unitMap[unitId].parentId != null
			)
			.sort((targetA, targetB) => {
				const selectedUnitPreference =
					(selectedUnit.value === targetA ? -1 : 1) -
					(selectedUnit.value === targetB ? -1 : 1);
				if (selectedUnitPreference !== 0) return selectedUnitPreference;
				const isPinnedPreference =
					(pinnedUnits.value.has(targetA) ? -1 : 1) -
					(pinnedUnits.value.has(targetB) ? -1 : 1);
				if (isPinnedPreference !== 0) return isPinnedPreference;
				const hasParentPreference =
					(sharedState.currentState.value.unitMap[targetA].parentId != null
						? -1
						: 1) -
					(sharedState.currentState.value.unitMap[targetB].parentId != null
						? -1
						: 1);
				if (hasParentPreference !== 0) return hasParentPreference;
				return targetA.localeCompare(targetB);
			});
		const target = targets[0];
		if (target == null) {
			throw new Error(
				Object.keys(sharedState.currentState.value.unitMap).some(
					(unitId) =>
						sharedState.currentState.value.unitMap[unitId].type ===
						UnitType.Target
				)
					? 'No target units are sighted from another unit'
					: 'No target unit found'
			);
		}
		return editUnit(target);
	};

	const primaryUnitsByType = usePrimaryUnitsByType();

	const selectedFiringPair = computed(() => {
		if (
			primaryUnitsByType.value[UnitType.Artillery] == null ||
			primaryUnitsByType.value[UnitType.Target] == null
		)
			return undefined;
		return {
			artillery: primaryUnitsByType.value[UnitType.Artillery].id,
			target: primaryUnitsByType.value[UnitType.Target].id,
		};
	});

	const selectedFiringVector = computed({
		get() {
			if (selectedFiringPair.value == null) return undefined;
			return getFiringVector(
				selectedFiringPair.value.artillery,
				selectedFiringPair.value.target
			);
		},
		set(value: Vector) {
			if (selectedFiringPair.value == null) return;
			const windDrift = getUnitWindDrift(selectedFiringPair.value.artillery);
			if (isWindTooStrong(windDrift)) {
				throw new Error('Wind is too strong');
			}
			const artilleryPosition = getUnitResolvedVector(
				sharedState.currentState.value.unitMap,
				selectedFiringPair.value.artillery
			);
			setUnitResolvedVector(
				sharedState.currentState.value.unitMap,
				selectedFiringPair.value.target,
				artilleryPosition.addVector(applyWind(value, windDrift))
			);
			options.onUnitUpdated?.(selectedFiringPair.value.target);
		},
	});

	const selectedFiringVectorWithRounding = computed({
		get() {
			if (
				selectedFiringPair.value == null ||
				selectedFiringVector.value == null
			)
				return;
			const specs = getUnitSpecs(
				sharedState.currentState.value.unitMap,
				selectedFiringPair.value.artillery
			);
			if (specs == null || !specs.RANGE_INCREMENT)
				return selectedFiringVector.value;

			return Vector.fromAngularVector({
				azimuth: selectedFiringVector.value.azimuth,
				distance:
					Math.round(
						(selectedFiringVector.value.distance - specs.MIN_RANGE) /
							specs.RANGE_INCREMENT
					) *
						specs.RANGE_INCREMENT +
					specs.MIN_RANGE,
			});
		},
		set(value: Vector) {
			selectedFiringVector.value = value;
		},
	});

	const isFiringSolutionInRange = computed(() => {
		if (
			selectedFiringPair.value == null ||
			selectedFiringVector.value == null ||
			selectedFiringVectorWithRounding.value == null
		)
			return true;

		const specs = getUnitSpecs(
			sharedState.currentState.value.unitMap,
			selectedFiringPair.value.artillery
		);
		if (specs == null) return true;

		return (
			selectedFiringVectorWithRounding.value.distance >= specs.MIN_RANGE &&
			selectedFiringVectorWithRounding.value.distance <= specs.MAX_RANGE
		);
	});

	const overrideFiringSolution = () => {
		if (selectedFiringPair.value == null) {
			throw new Error('No firing pair found');
		}

		const pinnedInput = document.querySelector<HTMLInputElement>(
			'.OverlayFiringSolution__container input'
		);
		const dialogInput = document.querySelector<HTMLInputElement>(
			'.FiringSolution__dialog input'
		);
		const firingSolutionInput = pinnedInput ?? dialogInput;

		if (firingSolutionInput == null) {
			throw new Error('Failed to find firing solution input');
		}
		firingSolutionInput.select();
		window.electronApi?.focusOverlay();
	};

	const assertCanEditWind = () => {
		const { unitMap } = sharedState.currentState.value;
		if (!Object.keys(unitMap).some((unitId) => getUnitSpecs(unitMap, unitId))) {
			throw new Error('No artillery unit with wind specs');
		}
	};
	const confirmWindChange = (newWind: Vector) => {
		const currentWind = Vector.fromAngularVector(
			sharedState.currentState.value.wind
		);
		const change = currentWind.getRelativeOffset(newWind).distance;
		if (
			currentWind.distance === 0 ||
			change <= SIGNIFICANT_WIND_CHANGE_IN_TIERS
		) {
			return true;
		}

		window.electronApi?.focusOverlay();
		return confirm(
			`This would change the wind from ${formatWind(currentWind)} to ${formatWind(newWind)}. Are you sure?`
		);
	};
	const editWind = (
		unitId: string,
		firingSolution: Vector,
		removeUnitAfter: boolean = true
	) => {
		const unit = sharedState.currentState.value.unitMap[unitId];
		if (unit == null) return false;
		if (unit.type !== UnitType.LandingZone) {
			throw new Error('Only landing zones can update wind');
		}
		if (selectedFiringPair.value == null) {
			throw new Error('No artillery found');
		}
		const specs = getUnitSpecs(
			sharedState.currentState.value.unitMap,
			selectedFiringPair.value.artillery
		);
		if (specs == null) {
			throw new Error('The selected artillery has no wind specs');
		}

		const artilleryPosition = getUnitResolvedVector(
			sharedState.currentState.value.unitMap,
			selectedFiringPair.value.artillery
		);
		const landingPosition = getUnitResolvedVector(
			sharedState.currentState.value.unitMap,
			unit.id
		);

		const newWind = measureWind(
			firingSolution,
			artilleryPosition.getRelativeOffset(landingPosition),
			specs,
			settings.value.windDriftMode
		);
		if (!confirmWindChange(newWind)) return false;
		sharedState.currentState.value.wind = newWind.angularVector;

		if (removeUnitAfter) {
			removeUnit(unitId);
		}

		options.onWindUpdated?.();
		return true;
	};

	const resetWind = () => {
		sharedState.currentState.value.wind = Vector.fromAngularVector({
			azimuth: 0,
			distance: 0,
		}).angularVector;
		options.onWindUpdated?.();
	};

	const resetViewport = () => {
		if (!settings.value.lockRotate) viewport.value.resetRotation();

		const unitVectors = Object.values(
			sharedState.currentState.value.unitMap
		).map((unit) => {
			return getUnitResolvedVector(
				sharedState.currentState.value.unitMap,
				unit.id
			);
		});

		const center = unitVectors
			.reduce(
				(sum, vector) => {
					return sum.addVector(vector);
				},
				Vector.fromCartesianVector({ x: 0, y: 0 })
			)
			.scale(1 / (unitVectors.length || 1));

		if (!settings.value.lockZoom && !settings.value.lockPan) {
			if (unitVectors.length > 1) {
				const maxOffset = Math.max(
					0,
					...unitVectors.map((vector) => {
						return Math.abs(vector.addVector(center.scale(-1)).distance);
					})
				);

				viewport.value.zoomTo(0.8 / (maxOffset / 100));
			} else {
				viewport.value.zoomTo(1);
			}
		}

		if (!settings.value.lockPan) viewport.value.panTo(center);
	};

	useScopePerKey(
		computed(() => sharedState.currentState.value.unitMap),
		(key) => {
			watchEffect(() => {
				const unit = sharedState.currentState.value.unitMap[key];
				if (unit?.parentId == null) return;
				const parent = sharedState.currentState.value.unitMap[unit.parentId];
				if (parent == null) {
					removeUnit(unit.id);
				}
			});
		}
	);

	useEventListener('keydown', (event) => {
		if (event.key === 'Tab' && event.ctrlKey) {
			event.preventDefault();
			const unitIdList = Object.keys(sharedState.currentState.value.unitMap);

			if (selectedUnit.value == null) {
				selectedUnit.value =
					unitIdList[event.shiftKey ? unitIdList.length - 1 : 0];
				return;
			}

			const selectedUnitIndex = unitIdList.indexOf(selectedUnit.value);
			if (selectedUnitIndex === -1) return;

			if (event.shiftKey) {
				selectedUnit.value =
					unitIdList[
						(selectedUnitIndex - 1 + unitIdList.length) % unitIdList.length
					];
			} else {
				selectedUnit.value =
					unitIdList[(selectedUnitIndex + 1) % unitIdList.length];
			}
		} else if (event.key === 'Delete' && event.ctrlKey && selectedUnit.value) {
			event.preventDefault();
			removeUnit(selectedUnit.value);
		} else if (event.key === 'z' && event.ctrlKey) {
			event.preventDefault();
			sharedState.undo(sharedState.user);
		} else if (event.key === 'y' && event.ctrlKey) {
			event.preventDefault();
			sharedState.redo();
		}
	});

	const returnFocusOnEscape = (event: KeyboardEvent) => {
		if (event.key === 'Escape') checkWindowFocus();
	};
	useEventListener('keydown', returnFocusOnEscape, { capture: true });

	window.electronApi?.onKeyboardShortcutPressed((command) =>
		withHandlingAsync(async () => {
			switch (command) {
				case KeyboardCommand.CalibrateWind:
					await calibrateWind();
					break;
				case KeyboardCommand.EditTarget:
					await editTarget();
					break;
				case KeyboardCommand.OverrideFiringSolution:
					overrideFiringSolution();
					break;
			}
		})
	);

	const updateMouseActive = () => {
		mouseActive.value = document.querySelector('.MouseCapture:hover') != null;
	};
	useEventListener('pointermove', updateMouseActive);
	updateMouseActive();

	const checkWindowFocus = () => {
		if (!overlayOpen.value) window.electronApi?.blurOverlay();
	};

	watch(
		() => overlayOpen.value || mouseActive.value,
		(active) => {
			if (active) {
				window.electronApi?.enableMouse();
			} else {
				window.electronApi?.disableMouse();
			}
		},
		{ immediate: true }
	);

	return {
		addUnit,
		removeUnit,
		setUnitSource,
		getUnitWindDrift,
		getFiringVector,
		calibrateWind,
		editWind,
		resetWind,
		resetViewport,
		checkWindowFocus,

		overlayOpen,
		cursor,
		sharedState,
		unitSelector,
		selectedUnit,
		pinnedUnits,
		highlightedUnits,
		draggingUnits,
		selectedFiringPair,
		selectedFiringVector,
		selectedFiringVectorWithRounding,
		isFiringSolutionInRange,
		containerElement,
		viewport,
		viewportControl,
	};
}
