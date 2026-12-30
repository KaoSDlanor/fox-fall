import type { MapIconInternal } from '@packages/data/dist/map-icons';
import { type MapIconType, Team, TEAM_COLOR } from '@packages/foxhole-api';
import {
	MAP_ICONS_BY_API,
	MAP_ICONS_BY_NAME,
} from '@/assets/images/map-icons';

export type TeamIcon = MapIconType | MapIconInternal;

// SVG filters multiply colours in linear RGB but canvases do so in sRGB, this makes both give the same colour
const linearToSrgb = (value: number) =>
	value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;

function tintIcon(icon: HTMLImageElement, team: Team) {
	const canvas = document.createElement('canvas');
	canvas.width = icon.width;
	canvas.height = icon.height;
	const context = canvas.getContext('2d');
	if (context == null) throw new Error('Failed to get icon canvas context');

	const { r, g, b } = TEAM_COLOR[team];
	const [red, green, blue] = [r, g, b].map((channel) =>
		Math.round(linearToSrgb(channel / 255) * 255)
	);
	context.drawImage(icon, 0, 0);
	context.globalCompositeOperation = 'multiply';
	context.fillStyle = `rgb(${red} ${green} ${blue})`;
	context.fillRect(0, 0, canvas.width, canvas.height);
	context.globalCompositeOperation = 'destination-in';
	context.drawImage(icon, 0, 0);
	return canvas;
}

export function useTeamIcons(onLoaded: () => unknown) {
	const icons = new Map<string, HTMLCanvasElement>();
	const getKey = (icon: TeamIcon, team: Team) => `${team}:${icon}`;

	for (const [key, url] of Object.entries({
		...MAP_ICONS_BY_API,
		...MAP_ICONS_BY_NAME,
	})) {
		if (!url) continue;
		const image = new Image();
		image.src = url;
		image.onload = () => {
			for (const team of Object.values(Team)) {
				icons.set(getKey(key as TeamIcon, team), tintIcon(image, team));
			}
			onLoaded();
		};
	}

	const getTeamIcon = (icon: TeamIcon, team: Team) =>
		icons.get(getKey(icon, team));

	return { getTeamIcon };
}
