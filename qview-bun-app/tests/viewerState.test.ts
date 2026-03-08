import { describe, expect, test } from "bun:test";
import {
	buildStageTransform,
	createDefaultViewerState,
	getFitScale,
	getOrientedSize,
} from "../src/mainview/viewerState";

describe("viewer state", () => {
	test("builds a composed transform in translate/rotate/scale order", () => {
		const state = createDefaultViewerState();
		state.panX = 24;
		state.panY = -8;
		state.rotationDeg = 90;
		state.scaleX = -1;
		state.zoom = 1.5;

		expect(buildStageTransform(state, 0.5)).toBe(
			"translate(24px, -8px) rotate(90deg) scale(-0.75, 0.75)",
		);
	});

	test("swaps media dimensions at 90 degree rotations", () => {
		expect(getOrientedSize(1200, 800, 90)).toEqual({ width: 800, height: 1200 });
		expect(getOrientedSize(1200, 800, 180)).toEqual({ width: 1200, height: 800 });
	});

	test("fits rotated media to the container", () => {
		expect(getFitScale(800, 600, 1200, 800, 90)).toBeCloseTo(0.5, 5);
	});
});
