import { describe, expect, test } from "bun:test";
import { GifPlaybackController } from "../src/mainview/gifPlayback";

describe("gif playback controller", () => {
	test("toggles pause state and steps frames", () => {
		const controller = new GifPlaybackController(3);

		expect(controller.isPaused()).toBe(false);
		expect(controller.togglePause()).toBe(true);
		expect(controller.isPaused()).toBe(true);

		expect(controller.getCurrentFrame()).toBe(0);
		expect(controller.stepForward()).toBe(1);
		expect(controller.stepForward()).toBe(2);
		expect(controller.stepForward()).toBe(0);
	});

	test("clamps speed and derives playback delays", () => {
		const controller = new GifPlaybackController(2);
		controller.decreaseSpeed();
		controller.decreaseSpeed();
		controller.decreaseSpeed();
		controller.decreaseSpeed();

		expect(controller.getSpeed()).toBe(0.1);
		expect(controller.getDelayMs(120)).toBe(1200);

		for (let index = 0; index < 50; index += 1) {
			controller.increaseSpeed();
		}

		expect(controller.getSpeed()).toBe(10);
		expect(controller.getDelayMs(120)).toBe(20);
	});
});
