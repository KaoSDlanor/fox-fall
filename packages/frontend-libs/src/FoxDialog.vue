<template>
	<Teleport to="body">
		<div
			ref="containerElement"
			class="FoxDialog__container"
			:class="{
				'FoxDialog__container-rolled-up': rolledUp,
				'FoxDialog__container-moving': drag != null,
				'FoxDialog__container-visible': resolvedVisibility,
				MouseCapture: pinned || focusedRecently,
			}"
			v-bind="$attrs"
			:style="containerStyle"
			@pointerdown.stop="containerElement.focus()"
			@contextmenu.stop
			@wheel.stop
			@pointerup.stop.prevent
			@pointermove="onDragMove"
			@lostpointercapture="drag = null"
			@keydown.stop="onKeyDown"
			tabindex="-1"
		>
			<h1 class="FoxDialog__header" @pointerdown.stop.prevent="onDragStart">
				<slot name="header" />
				<span
					class="FoxDialog__header-actions"
					@doubleclick.stop
					@pointerdown.stop="containerElement.focus()"
				>
					<slot name="header-actions" />
					<PrimeButton
						v-if="!props.disableRollUp"
						class="FoxDialog__header-action"
						:class="{ 'FoxDialog__header-action--persistent': rolledUp }"
						variant="text"
						severity="secondary"
						@pointerdown.prevent="rolledUp = !rolledUp"
						:title="rolledUp ? 'Roll down' : 'Roll up (only show the title bar, hide the content)'"
					>
						<i
							class="pi"
							:class="{
								'pi-chevron-up': !rolledUp,
								'pi-chevron-down': rolledUp,
							}"
						/>
					</PrimeButton>
					<PrimeButton
						v-if="!props.disableMove"
						class="FoxDialog__header-action"
						:class="{
							'FoxDialog__header-action--persistent': anchorMenuOpen,
							'FoxDialog__header-action--active': lockedAnchor,
						}"
						variant="text"
						:severity="lockedAnchor ? undefined : 'secondary'"
						:popovertarget="anchorMenuId"
						title="Anchor position"
					>
						<AnchorIcon />
					</PrimeButton>
					<PrimeButton
						v-if="!props.disablePin"
						class="FoxDialog__header-action"
						:class="{
							'FoxDialog__header-action--persistent': pinned,
							'FoxDialog__header-action--active': pinned,
						}"
						variant="text"
						:severity="pinned ? undefined : 'secondary'"
						@pointerdown="pinned = !pinned"
						:title="pinned ? 'Unpin' : 'Pin (show while overlay is closed)'"
					>
						<ThumbtackFilledIcon v-if="pinned" />
						<i v-else class="pi pi-thumbtack" />
					</PrimeButton>
					<PrimeButton
						v-if="!pinned && !props.disableClose"
						class="FoxDialog__header-action FoxDialog__header-action--persistent"
						variant="text"
						severity="secondary"
						@pointerdown.stop="visible = false"
						title="Close"
					>
						<i class="pi pi-times" />
					</PrimeButton>
				</span>
			</h1>
			<div class="FoxDialog__body">
				<slot />
			</div>
			<AnchorMenu
				class="MouseCapture"
				v-if="!props.disableMove"
				ref="anchorMenu"
				:id="anchorMenuId"
				:anchor="getAnchor(position)"
				:locked="lockedAnchor != null"
				:resettable="positionOverride != null"
				@select="moveTo(containerElement.getBoundingClientRect(), $event)"
				@reset="resetPosition"
				@toggle="anchorMenuOpen = $event.newState === 'open'"
			/>
			<AnchorIndicator
				v-if="drag?.moved || anchorMenuOpen"
				:anchor="getAnchor(position)"
			/>
		</div>
	</Teleport>
</template>

<style lang="scss">
	@use "@/styles/constants" as constants;
	@use "@/styles/mixins/surface" as surface;

	.FoxDialog__container {
		position: fixed;
		inset: auto;
		display: grid;
		grid-template-rows: auto 1fr;
		grid-template-columns: auto;
		align-items: inherit;
		overflow: hidden;

		font-size: calc(0.7em);

		color: var(--color-primary);
		@include surface.cut-corners(0 1em 0 0);
		@include surface.floating-panel();

		&:focus,
		&:has(:focus) {
			border-color: color-mix(in srgb, constants.$accent 40%, constants.$line);
			outline: none;

			.FoxDialog__header {
				background: var(
					--header-focused-background,
					color-mix(in srgb, constants.$marking 20%, constants.$panel)
				);
			}
		}

		&.FoxDialog__container-moving {
			cursor: grabbing !important;

			> * {
				pointer-events: none;
			}
			&::after {
				content: "";
				position: fixed;
				inset: 0;
				z-index: 1;
			}
		}

		z-index: 2;
		&.FoxDialog__container-rolled-up:not(:has(.FoxDialog__body:focus-within)) {
			z-index: 1;
		}
		&:focus,
		&:focus-within {
			z-index: 3;
		}
		&.FoxDialog__container-moving {
			z-index: 4;
		}

		&:not(.FoxDialog__container-visible) {
			opacity: 0;
			pointer-events: none;
		}
	}

	.FoxDialog__header {
		display: flex;
		flex-direction: row;
		align-items: center;

		color: constants.$marking;
		border-bottom: 2px solid;

		margin: 0;
		padding: 0.35em 1.1em 0.35em 0.8em;
		min-height: 2.6em;
		gap: 0.5em;
		cursor: grab;

		font-family: constants.$title_font;
		font-size: 1em;
		font-weight: 400;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		user-select: none;

		&::before {
			content: "";
			flex: none;
			width: 1.2em;
			height: 0.85em;
			background: repeating-linear-gradient(
				90deg,
				currentColor 0 0.26em,
				transparent 0.26em 0.47em
			);
			transform: skewX(-20deg);
		}

		.icon {
			color: inherit;
		}
	}

	.FoxDialog__header-actions {
		margin-left: auto;
		display: flex;
		flex-direction: row;
		align-items: center;
		cursor: pointer;
	}

	.FoxDialog__header-action {
		font-size: inherit;
		--p-button-padding-x: 0.4em;
		--p-button-padding-y: 0.4em;
		.pi,
		.icon {
			font-size: inherit;
		}

		@media (hover: hover) {
			.FoxDialog__container:not(:hover)
				.FoxDialog__header-actions:not(:focus-within)
				&:not(.FoxDialog__header-action--persistent) {
				opacity: 0;
			}
		}
	}

	.FoxDialog__container-rolled-up:not(:has(.FoxDialog__body:focus-within)) {
		.FoxDialog__header {
			border-bottom-width: 0;
		}

		.FoxDialog__body {
			opacity: 0;
			pointer-events: none;
			height: 0;
			overflow: hidden;
		}
	}

	.FoxDialog__body {
		position: relative;
		display: grid;
		grid-template-rows: auto;
		grid-template-columns: auto;
		align-items: inherit;
		overflow: auto;
	}
</style>

<script setup lang="ts">
	import {
		until,
		useElementBounding,
		useEventListener,
		useFocus,
		useFocusWithin,
		useWindowSize,
	} from "@vueuse/core";
	import PrimeButton from "primevue/button";
	import { computed, CSSProperties, ref, shallowRef, useId, watch } from "vue";
	import { uiDisabled } from "@/globals/ui-disabled";
	import AnchorIcon from "@/icons/AnchorIcon.vue";
	import ThumbtackFilledIcon from "@/icons/ThumbtackFilledIcon.vue";
	import AnchorIndicator from "./dialog/AnchorIndicator.vue";
	import AnchorMenu from "./dialog/AnchorMenu.vue";
	import {
		getAnchor,
		getPosition,
		type Anchor,
		type PositionOverride,
		type Rect,
	} from "./dialog/position";

	export type { PositionOverride };

	const props = defineProps<{
		persistPositionId?: string;
		defaultPositionOverride?: PositionOverride;
		disableClose?: boolean;
		disablePin?: boolean;
		disableRollUp?: boolean;
		disableMove?: boolean;
	}>();

	const emit = defineEmits<{
		(event: "dialog-blur"): void;
	}>();

	const containerElement = shallowRef<HTMLDivElement>(null!);
	const visible = defineModel("visible", { type: Boolean, required: true });
	const pinned = defineModel("pinned", { type: Boolean });
	const rolledUp = defineModel("rolledUp", { type: Boolean });

	const bounds = useElementBounding(containerElement);
	const windowSize = useWindowSize();

	const positionOverride = defineModel<PositionOverride | undefined>(
		"positionOverride"
	);

	const { focused: hasFocusWithin } = useFocusWithin(containerElement);
	const { focused: hasFocusContainer } = useFocus(containerElement);
	const hasFocus = computed(
		() => hasFocusWithin.value || hasFocusContainer.value
	);
	const focusedRecently = ref(hasFocus.value);
	watch(hasFocus, (value) => {
		if (value) {
			focusedRecently.value = true;
		} else {
			Promise.race([
				new Promise((resolve) => setTimeout(resolve, 100)),
				until(hasFocus).toBe(true),
			]).then(() => {
				focusedRecently.value = hasFocus.value;
			});
		}
	});

	const resolvedVisibility = computed(() => {
		if (uiDisabled.value) return false;
		return (
			drag.value != null || focusedRecently.value || visible.value
		);
	});

	const position = computed(() => {
		return positionOverride.value ?? props.defaultPositionOverride ?? {};
	});
	const lockedAnchor = computed(() =>
		position.value.anchorLocked ? getAnchor(position.value) : undefined
	);

	const containerStyle = computed(() => {
		const output: CSSProperties = {};

		const margin = "0.5em";
		if (position.value.top != null) {
			output.top = `clamp(${margin}, ${position.value.top}vh - ${position.value.centerY ? bounds.height.value / 2 : 0}px, 100vh - ${bounds.height.value}px - ${margin})`;
		}

		if (position.value.left != null) {
			output.left = `clamp(${margin}, ${position.value.left}vw - ${position.value.centerX ? bounds.width.value / 2 : 0}px, 100vw - ${bounds.width.value}px - ${margin})`;
		}

		if (position.value.bottom != null) {
			output.bottom = `clamp(${margin}, ${position.value.bottom}vh - ${position.value.centerY ? bounds.height.value / 2 : 0}px, 100vh - ${bounds.height.value}px - ${margin})`;
		}

		if (position.value.right != null) {
			output.right = `clamp(${margin}, ${position.value.right}vw - ${position.value.centerX ? bounds.width.value / 2 : 0}px, 100vw - ${bounds.width.value}px - ${margin})`;
		}

		output.maxHeight = `calc(100vh - ${margin} * 2)`;
		output.maxWidth = `calc(100vw - ${margin} * 2)`;

		return output;
	});

	const anchorMenu = shallowRef<InstanceType<typeof AnchorMenu> | null>(null);
	const anchorMenuId = useId();
	const anchorMenuOpen = ref(false);

	const onKeyDown = (event: KeyboardEvent) => {
		if (event.key === "Escape" && !anchorMenuOpen.value) {
			(
				containerElement.value!.querySelector(":focus") as HTMLElement
			)?.blur();
			emit("dialog-blur");
			if (!pinned.value && !props.disableClose) {
				visible.value = false;
			}
		}
	};

	useEventListener("keydown", onKeyDown);

	const storageKey = computed(
		() =>
			props.persistPositionId &&
			`fox-dialog-position-${props.persistPositionId}`
	);

	const moveTo = (rect: Rect, lockedAnchor?: Anchor) => {
		const newPosition = getPosition(
			rect,
			{ width: windowSize.width.value, height: windowSize.height.value },
			lockedAnchor
		);
		positionOverride.value = newPosition;
		if (storageKey.value) {
			localStorage.setItem(storageKey.value, JSON.stringify(newPosition));
		}
	};

	const resetPosition = () => {
		positionOverride.value = undefined;
		if (storageKey.value) localStorage.removeItem(storageKey.value);
	};

	type Drag = {
		pointerX: number;
		pointerY: number;
		rect: DOMRect;
		moved: boolean;
	};
	const drag = ref<Drag | null>(null);

	const onDragStart = (event: PointerEvent) => {
		containerElement.value.focus();
		containerElement.value.setPointerCapture(event.pointerId);
		drag.value = {
			pointerX: event.clientX,
			pointerY: event.clientY,
			rect: containerElement.value.getBoundingClientRect(),
			moved: false,
		};
	};

	const onDragMove = (event: PointerEvent) => {
		if (drag.value == null) return;
		event.stopPropagation();
		event.preventDefault();

		const offsetX = event.clientX - drag.value.pointerX;
		const offsetY = event.clientY - drag.value.pointerY;
		if (!drag.value.moved && offsetX === 0 && offsetY === 0) return;
		drag.value.moved = true;

		const { left, top, width, height } = drag.value.rect;
		moveTo(
			{ left: left + offsetX, top: top + offsetY, width, height },
			lockedAnchor.value
		);
	};

	watch(
		() => [storageKey.value, pinned.value, visible.value],
		() => {
			if (storageKey.value) {
				const savedPosition = localStorage.getItem(storageKey.value);
				if (savedPosition) {
					positionOverride.value = JSON.parse(savedPosition);
				}
			}
		},
		{ immediate: true }
	);

	watch(focusedRecently, (value) => {
		if (!value) {
			emit("dialog-blur");
		}
	});

	watch(resolvedVisibility, (value) => {
		if (!value) anchorMenu.value?.close();
	});
</script>
