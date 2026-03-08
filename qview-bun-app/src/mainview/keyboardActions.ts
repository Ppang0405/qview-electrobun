export type KeyboardPlatform = "mac" | "windows" | "linux";

export type KeyboardAction =
	| "next"
	| "previous"
	| "first"
	| "last"
	| "rotateRight"
	| "rotateLeft"
	| "mirror"
	| "flip"
	| "zoomIn"
	| "zoomOut"
	| "resetZoom"
	| "actualSize"
	| "toggleFullscreen"
	| "exitFullscreen"
	| "openFile"
	| "newWindow"
	| "togglePause"
	| "nextFrame"
	| "decreaseSpeed"
	| "increaseSpeed"
	| "toggleFileInfo"
	| "paste";

export type KeyboardInput = {
	key: string;
	ctrlKey: boolean;
	metaKey: boolean;
	altKey: boolean;
	platform: KeyboardPlatform;
	isFullScreen: boolean;
};

export function getKeyboardAction(input: KeyboardInput): KeyboardAction | null {
	const key = input.key.length === 1 ? input.key.toLowerCase() : input.key;
	const modifierKey = input.platform === "mac" ? input.metaKey : input.ctrlKey;
	const macFullScreen = input.platform === "mac" && input.metaKey && input.ctrlKey && key === "f";

	if (key === "F11" || (input.altKey && key === "Enter") || macFullScreen) {
		return "toggleFullscreen";
	}

	if (key === "Escape" && input.isFullScreen) {
		return "exitFullscreen";
	}

	switch (key) {
		case "ArrowRight":
			return "next";
		case "ArrowLeft":
			return "previous";
		case "Home":
			return "first";
		case "End":
			return "last";
		case "ArrowUp":
			return modifierKey ? null : "rotateRight";
		case "ArrowDown":
			return modifierKey ? null : "rotateLeft";
		case "f":
			if (modifierKey) return "flip";
			return "mirror";
		case "+":
		case "=":
			return modifierKey ? "zoomIn" : null;
		case "-":
			return modifierKey ? "zoomOut" : null;
		case "0":
			return modifierKey ? "resetZoom" : null;
		case "o":
			return modifierKey ? "openFile" : "actualSize";
		case "n":
			return modifierKey ? "newWindow" : "nextFrame";
		case "p":
			return modifierKey ? null : "togglePause";
		case "[":
			return "decreaseSpeed";
		case "]":
			return "increaseSpeed";
		case "i":
			return "toggleFileInfo";
		case "v":
			return modifierKey ? "paste" : null;
		default:
			return null;
	}
}
