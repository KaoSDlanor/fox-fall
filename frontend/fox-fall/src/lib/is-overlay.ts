import { ref } from 'vue';

export const isDesktopApp = 'electronApi' in window;

export const isOverlay = ref(isDesktopApp);

window.electronApi?.onIsOverlayChanged((newValue) => {
	isOverlay.value = newValue;
});
window.electronApi?.getIsOverlay().then((newValue) => {
	isOverlay.value = newValue;
});
