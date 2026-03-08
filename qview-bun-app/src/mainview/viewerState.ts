export type FitMode = "fit" | "actual";

export type ViewerState = {
	zoom: number;
	panX: number;
	panY: number;
	rotationDeg: number;
	scaleX: number;
	scaleY: number;
	fitMode: FitMode;
};

export function createDefaultViewerState(): ViewerState {
	return {
		zoom: 1,
		panX: 0,
		panY: 0,
		rotationDeg: 0,
		scaleX: 1,
		scaleY: 1,
		fitMode: "fit",
	};
}

export function clampZoom(zoom: number, min = 0.1, max = 10): number {
	return Math.max(min, Math.min(max, zoom));
}

export function buildStageTransform(state: ViewerState, baseScale: number): string {
	const totalScale = (state.fitMode === "fit" ? baseScale : 1) * state.zoom;
	return `translate(${state.panX}px, ${state.panY}px) rotate(${state.rotationDeg}deg) scale(${totalScale * state.scaleX}, ${totalScale * state.scaleY})`;
}

export function getOrientedSize(
	width: number,
	height: number,
	rotationDeg: number,
): { width: number; height: number } {
	const normalized = Math.abs(rotationDeg % 180);
	if (normalized === 90) {
		return { width: height, height: width };
	}

	return { width, height };
}

export function getFitScale(
	containerWidth: number,
	containerHeight: number,
	mediaWidth: number,
	mediaHeight: number,
	rotationDeg: number,
): number {
	if (containerWidth <= 0 || containerHeight <= 0 || mediaWidth <= 0 || mediaHeight <= 0) {
		return 1;
	}

	const oriented = getOrientedSize(mediaWidth, mediaHeight, rotationDeg);
	return Math.min(containerWidth / oriented.width, containerHeight / oriented.height, 1);
}
