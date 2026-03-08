import { describe, expect, test } from "bun:test";
import { getKeyboardAction } from "../src/mainview/keyboardActions";

describe("keyboard actions", () => {
	test("maps open file and new window shortcuts", () => {
		expect(
			getKeyboardAction({
				key: "o",
				ctrlKey: true,
				metaKey: false,
				altKey: false,
				platform: "windows",
				isFullScreen: false,
			}),
		).toBe("openFile");

		expect(
			getKeyboardAction({
				key: "n",
				ctrlKey: false,
				metaKey: true,
				altKey: false,
				platform: "mac",
				isFullScreen: false,
			}),
		).toBe("newWindow");
	});

	test("maps fullscreen accelerators and escape exit", () => {
		expect(
			getKeyboardAction({
				key: "Enter",
				ctrlKey: false,
				metaKey: false,
				altKey: true,
				platform: "linux",
				isFullScreen: false,
			}),
		).toBe("toggleFullscreen");

		expect(
			getKeyboardAction({
				key: "Escape",
				ctrlKey: false,
				metaKey: false,
				altKey: false,
				platform: "linux",
				isFullScreen: true,
			}),
		).toBe("exitFullscreen");
	});

	test("distinguishes mirror from flip", () => {
		expect(
			getKeyboardAction({
				key: "f",
				ctrlKey: false,
				metaKey: false,
				altKey: false,
				platform: "windows",
				isFullScreen: false,
			}),
		).toBe("mirror");

		expect(
			getKeyboardAction({
				key: "f",
				ctrlKey: true,
				metaKey: false,
				altKey: false,
				platform: "windows",
				isFullScreen: false,
			}),
		).toBe("flip");
	});

	test("leaves Ctrl/Cmd+P unbound so it does not hijack print", () => {
		expect(
			getKeyboardAction({
				key: "p",
				ctrlKey: true,
				metaKey: false,
				altKey: false,
				platform: "windows",
				isFullScreen: false,
			}),
		).toBe(null);

		expect(
			getKeyboardAction({
				key: "p",
				ctrlKey: false,
				metaKey: true,
				altKey: false,
				platform: "mac",
				isFullScreen: false,
			}),
		).toBe(null);
	});
});
