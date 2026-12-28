export type PositionOverride = {
	top?: number;
	left?: number;
	bottom?: number;
	right?: number;
	centerX?: boolean;
	centerY?: boolean;
	anchorLocked?: boolean;
};

export type AxisAnchor = 'start' | 'center' | 'end';
export type Anchor = { x: AxisAnchor; y: AxisAnchor };

type Size = { width: number; height: number };
export type Rect = Size & { left: number; top: number };

const toPercentage = (value: number, total: number) => (value * 100) / total;

const getAxisAnchor = (
	centered: boolean | undefined,
	end: number | undefined
): AxisAnchor => {
	if (centered) return 'center';
	return end != null ? 'end' : 'start';
};

export const getAnchor = (position: PositionOverride): Anchor => ({
	x: getAxisAnchor(position.centerX, position.right),
	y: getAxisAnchor(position.centerY, position.bottom),
});

const getClosestEdge = (
	start: number,
	size: number,
	screenSize: number
): AxisAnchor => (start + size / 2 < screenSize / 2 ? 'start' : 'end');

const getClosestCorner = (rect: Rect, screen: Size): Anchor => ({
	x: getClosestEdge(rect.left, rect.width, screen.width),
	y: getClosestEdge(rect.top, rect.height, screen.height),
});

const getAnchoredPosition = (
	rect: Rect,
	anchor: Anchor,
	screen: Size
): PositionOverride => {
	const position: PositionOverride = {};

	if (anchor.x === 'start') {
		position.left = toPercentage(rect.left, screen.width);
	} else if (anchor.x === 'end') {
		position.right = toPercentage(
			screen.width - rect.left - rect.width,
			screen.width
		);
	} else {
		position.left = toPercentage(rect.left + rect.width / 2, screen.width);
		position.centerX = true;
	}

	if (anchor.y === 'start') {
		position.top = toPercentage(rect.top, screen.height);
	} else if (anchor.y === 'end') {
		position.bottom = toPercentage(
			screen.height - rect.top - rect.height,
			screen.height
		);
	} else {
		position.top = toPercentage(rect.top + rect.height / 2, screen.height);
		position.centerY = true;
	}

	return position;
};

export const getPosition = (
	rect: Rect,
	screen: Size,
	lockedAnchor?: Anchor
): PositionOverride => ({
	...getAnchoredPosition(
		rect,
		lockedAnchor ?? getClosestCorner(rect, screen),
		screen
	),
	anchorLocked: lockedAnchor != null,
});
