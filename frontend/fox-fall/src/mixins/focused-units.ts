import { type Unit, UnitType } from '@packages/data/dist/artillery/unit';
import { artillery } from '@/lib/globals';
import { computed } from 'vue';

export function useFocusedUnitIds() {
	return computed(() => {
		const focusedUnits = [...artillery.highlightedUnits.value];

		if (artillery.selectedUnit.value != null) {
			focusedUnits.push(artillery.selectedUnit.value);
		}

		focusedUnits.push(...artillery.pinnedUnits.value);

		const artilleryUnitIds = Object.keys(artillery.sharedState.currentState.value.unitMap).filter(
			(unitId) => artillery.sharedState.currentState.value.unitMap[unitId].type === UnitType.Artillery
		);
		if (
			artilleryUnitIds.length === 1 &&
			!focusedUnits.includes(artilleryUnitIds[0])
		) {
			focusedUnits.push(artilleryUnitIds[0]);
		}

		return Array.from(new Set(focusedUnits));
	});
};

export function useUnitsByType() {
	return computed(() => {
		const output: Record<UnitType, Unit[]> = {
			[UnitType.Artillery]: [],
			[UnitType.LandingZone]: [],
			[UnitType.Location]: [],
			[UnitType.Spotter]: [],
			[UnitType.Target]: [],
		};

		for (const unit of Object.values(artillery.sharedState.currentState.value.unitMap)) {
			output[unit.type].push(unit);
		}

		return output;
	});
};
