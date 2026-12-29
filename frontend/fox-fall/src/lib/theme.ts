import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';

export const theme = definePreset(Aura, {
	primitive: {
		borderRadius: {
			xs: '0',
			sm: '0',
			md: '0',
			lg: '0',
			xl: '0',
		},
		green: {
			200: '#c3dfba',
			300: '#a9d19c',
			400: '#8fc47f',
			950: '#141d11',
		},
		red: {
			200: '#f1b3ac',
			300: '#e88d83',
			400: '#e0675a',
		},
	},
	semantic: {
		primary: {
			50: '#fbf8ef',
			100: '#f4ecd5',
			200: '#ead8a5',
			300: '#dfc784',
			400: '#d3b768',
			500: '#bd9f4e',
			600: '#9a813d',
			700: '#776330',
			800: '#554723',
			900: '#362d17',
			950: '#1f1a0d',
		},
		colorScheme: {
			dark: {
				surface: {
					0: '#f2f1e8',
					50: '#e9e8df',
					100: '#dddcd0',
					200: '#cfcec1',
					300: '#bcbbae',
					400: '#9d9d8e',
					500: '#77786a',
					600: '#55564a',
					700: '#3b3c33',
					800: '#2d2e27',
					900: '#1b1c18',
					950: '#141511',
				},
			},
		},
	},
	components: {
		button: {
			colorScheme: {
				dark: {
					root: {
						danger: {
							background: '#a83e35',
							hoverBackground: '#b94c42',
							activeBackground: '#c95b50',
							borderColor: '#a83e35',
							hoverBorderColor: '#b94c42',
							activeBorderColor: '#c95b50',
							color: '#ffffff',
							hoverColor: '#ffffff',
							activeColor: '#ffffff',
						},
					},
				},
			},
		},
		dock: {
			root: {
				background: '{content.background}',
				borderColor: 'var(--color-edge)',
				padding: '0.2rem',
			},
			item: {
				padding: '0.05rem',
				size: '2.3rem',
			},
		},
		popover: {
			root: {
				borderColor: 'var(--color-edge)',
			},
		},
		tabs: {
			tab: {
				padding: '0.6em 0.8em',
				fontWeight: '500',
			},
			tabpanel: {
				padding: '0.9em 1em',
			},
		},
	},
});
