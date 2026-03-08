/**
 * qView - Webview Process
 * Fast, minimal image viewer
 */

import { Electroview } from "electrobun/view";
import type { ViewerRPC } from "../shared/types";
import { APP_TITLE_PREFIX, MAX_ZOOM, MIN_ZOOM, ZOOM_STEP } from "../shared/constants";
import { formatFileSize, getFilename, getFileExtension, toFileUrl } from "../shared/utils";
import {
	buildStageTransform,
	clampZoom,
	createDefaultViewerState,
	getFitScale,
	getOrientedSize,
	type ViewerState,
} from "./viewerState";
import { GifPlaybackController } from "./gifPlayback";
import { getKeyboardAction, type KeyboardPlatform } from "./keyboardActions";
import { canHandleDroppedFile, getNativeFilePath } from "./fileInput";
import { Navigation } from "./navigation";

const viewerRPC = Electroview.defineRPC<ViewerRPC>({
	handlers: {
		requests: {},
		messages: {},
	},
});
type ViewerBridge = typeof viewerRPC;

type FileInfo = {
	name: string;
	size: number;
	dimensions: string;
};

type ContextAction =
	| "open"
	| "previous"
	| "next"
	| "actual-size"
	| "fit"
	| "toggle-fullscreen"
	| "rotate-left"
	| "rotate-right"
	| "mirror"
	| "flip"
	| "toggle-file-info"
	| "clear-recents";

type ContextState = {
	hasCurrentFile: boolean;
	canGoPrevious: boolean;
	canGoNext: boolean;
	recentFiles: string[];
};

class ImageDisplay {
	private readonly containerElement = document.getElementById("image-container") as HTMLElement;
	private readonly stageElement = document.getElementById("media-stage") as HTMLElement;
	private readonly imageElement = document.getElementById("main-image") as HTMLImageElement;
	private readonly gifCanvas = document.getElementById("gif-canvas") as HTMLCanvasElement;
	private readonly loadingSpinner = document.getElementById("loading-spinner") as HTMLElement;
	private readonly errorMessage = document.getElementById("error-message") as HTMLElement;
	private readonly emptyState = document.getElementById("empty-state") as HTMLElement;
	private readonly fileInfoElement = document.getElementById("file-info") as HTMLElement;
	private readonly contextMenuElement = document.getElementById("context-menu") as HTMLElement;
	private readonly contextMenuContent = document.getElementById("context-menu-content") as HTMLElement;

	private onContextActionCallback?: (action: ContextAction) => void;
	private onRecentClickCallback?: (path: string) => void;

	constructor() {
		document.addEventListener("click", () => this.hideContextMenu());
		window.addEventListener("resize", () => this.hideContextMenu());
	}

	getContainer(): HTMLElement {
		return this.containerElement;
	}

	getStage(): HTMLElement {
		return this.stageElement;
	}

	getImageElement(): HTMLImageElement {
		return this.imageElement;
	}

	getCanvasElement(): HTMLCanvasElement {
		return this.gifCanvas;
	}

	showLoading(): void {
		this.loadingSpinner.classList.remove("hidden");
		this.hideError();
	}

	hideLoading(): void {
		this.loadingSpinner.classList.add("hidden");
	}

	showError(message: string): void {
		const errorText = this.errorMessage.querySelector(".error-text") as HTMLElement;
		errorText.textContent = message;
		this.errorMessage.classList.remove("hidden");
		this.hideLoading();
	}

	hideError(): void {
		this.errorMessage.classList.add("hidden");
	}

	clearMedia(): void {
		this.imageElement.removeAttribute("src");
		this.imageElement.classList.remove("active");
		this.gifCanvas.classList.remove("active");
		this.stageElement.classList.add("hidden");
		this.emptyState.classList.remove("hidden");
	}

	async showStaticImage(filePath: string): Promise<{ width: number; height: number }> {
		this.emptyState.classList.add("hidden");
		this.stageElement.classList.remove("hidden");
		this.gifCanvas.classList.remove("active");
		this.imageElement.classList.add("active");

		return new Promise((resolve, reject) => {
			this.imageElement.onload = async () => {
				try {
					if ("decode" in this.imageElement) {
						await this.imageElement.decode();
					}
				} catch {
					// decode() is best effort only.
				}

				resolve({
					width: this.imageElement.naturalWidth,
					height: this.imageElement.naturalHeight,
				});
			};
			this.imageElement.onerror = () => reject(new Error("Failed to load image"));
			this.imageElement.src = toFileUrl(filePath);
		});
	}

	prepareCanvas(width: number, height: number): CanvasRenderingContext2D {
		this.emptyState.classList.add("hidden");
		this.stageElement.classList.remove("hidden");
		this.imageElement.classList.remove("active");
		this.gifCanvas.classList.add("active");
		this.gifCanvas.width = width;
		this.gifCanvas.height = height;
		this.gifCanvas.style.width = `${width}px`;
		this.gifCanvas.style.height = `${height}px`;

		const context = this.gifCanvas.getContext("2d");
		if (!context) {
			throw new Error("Canvas 2D context unavailable.");
		}

		return context;
	}

	setStageSize(width: number, height: number): void {
		this.stageElement.style.width = `${width}px`;
		this.stageElement.style.height = `${height}px`;
	}

	setStageTransform(transform: string): void {
		this.stageElement.style.transform = transform;
	}

	showFileInfo(info: FileInfo): void {
		const infoText = this.fileInfoElement.querySelector(".info-text") as HTMLElement;
		infoText.textContent = `${info.name} • ${info.dimensions} • ${formatFileSize(info.size)}`;
		this.fileInfoElement.classList.remove("hidden");
		this.fileInfoElement.classList.add("visible");
	}

	hideFileInfo(): void {
		this.fileInfoElement.classList.remove("visible");
		this.fileInfoElement.classList.add("hidden");
	}

	openContextMenu(x: number, y: number, state: ContextState): void {
		this.contextMenuContent.replaceChildren();

		const makeActionButton = (
			label: string,
			action: ContextAction,
			enabled = true,
		): HTMLButtonElement => {
			const button = document.createElement("button");
			button.type = "button";
			button.className = "context-menu-item";
			button.textContent = label;
			button.disabled = !enabled;
			button.addEventListener("click", (event) => {
				event.stopPropagation();
				this.hideContextMenu();
				if (enabled) {
					this.onContextActionCallback?.(action);
				}
			});
			return button;
		};

		const addDivider = (): void => {
			const divider = document.createElement("div");
			divider.className = "context-menu-divider";
			this.contextMenuContent.append(divider);
		};

		this.contextMenuContent.append(
			makeActionButton("Open", "open"),
			makeActionButton("Previous", "previous", state.canGoPrevious),
			makeActionButton("Next", "next", state.canGoNext),
		);
		addDivider();
		this.contextMenuContent.append(
			makeActionButton("Actual Size", "actual-size", state.hasCurrentFile),
			makeActionButton("Fit to Window", "fit", state.hasCurrentFile),
			makeActionButton("Toggle Full Screen", "toggle-fullscreen"),
		);
		addDivider();
		this.contextMenuContent.append(
			makeActionButton("Rotate Left", "rotate-left", state.hasCurrentFile),
			makeActionButton("Rotate Right", "rotate-right", state.hasCurrentFile),
			makeActionButton("Mirror", "mirror", state.hasCurrentFile),
			makeActionButton("Flip", "flip", state.hasCurrentFile),
		);
		addDivider();
		this.contextMenuContent.append(
			makeActionButton("Show File Info", "toggle-file-info", state.hasCurrentFile),
		);

		const recentSection = document.createElement("div");
		recentSection.className = "context-menu-section";
		const recentLabel = document.createElement("div");
		recentLabel.className = "context-menu-label";
		recentLabel.textContent = "Recent Files";
		recentSection.append(recentLabel);

		if (state.recentFiles.length === 0) {
			const empty = document.createElement("div");
			empty.className = "context-menu-empty";
			empty.textContent = "No recent files";
			recentSection.append(empty);
		} else {
			for (const path of state.recentFiles.slice(0, 8)) {
				const button = document.createElement("button");
				button.type = "button";
				button.className = "context-menu-item context-menu-recent";
				button.textContent = getFilename(path);
				button.title = path;
				button.addEventListener("click", (event) => {
					event.stopPropagation();
					this.hideContextMenu();
					this.onRecentClickCallback?.(path);
				});
				recentSection.append(button);
			}

			recentSection.append(makeActionButton("Clear Recent Files", "clear-recents"));
		}

		addDivider();
		this.contextMenuContent.append(recentSection);

		this.contextMenuElement.style.left = `${x}px`;
		this.contextMenuElement.style.top = `${y}px`;
		this.contextMenuElement.classList.remove("hidden");
	}

	hideContextMenu(): void {
		this.contextMenuElement.classList.add("hidden");
	}

	onContextAction(callback: (action: ContextAction) => void): void {
		this.onContextActionCallback = callback;
	}

	onRecentClick(callback: (path: string) => void): void {
		this.onRecentClickCallback = callback;
	}
}

class ViewerController {
	private state: ViewerState = createDefaultViewerState();
	private mediaWidth = 0;
	private mediaHeight = 0;
	private fitScale = 1;
	private dragging = false;
	private dragStartX = 0;
	private dragStartY = 0;

	constructor(
		private readonly container: HTMLElement,
		private readonly stage: HTMLElement,
	) {
		this.setupPointerHandlers();
		window.addEventListener("resize", () => this.apply());
	}

	setMediaSize(width: number, height: number): void {
		this.mediaWidth = width;
		this.mediaHeight = height;
		this.stage.style.width = `${width}px`;
		this.stage.style.height = `${height}px`;
		this.resetForNewMedia();
	}

	resetForNewMedia(): void {
		this.state = createDefaultViewerState();
		this.apply();
	}

	zoomIn(): void {
		this.state.zoom = clampZoom(this.state.zoom + ZOOM_STEP, MIN_ZOOM, MAX_ZOOM);
		this.apply();
	}

	zoomOut(): void {
		this.state.zoom = clampZoom(this.state.zoom - ZOOM_STEP, MIN_ZOOM, MAX_ZOOM);
		this.apply();
	}

	fitToWindow(): void {
		this.state.fitMode = "fit";
		this.state.zoom = 1;
		this.state.panX = 0;
		this.state.panY = 0;
		this.apply();
	}

	setActualSize(): void {
		this.state.fitMode = "actual";
		this.state.zoom = 1;
		this.state.panX = 0;
		this.state.panY = 0;
		this.apply();
	}

	rotateRight(): void {
		this.state.rotationDeg = (this.state.rotationDeg + 90) % 360;
		this.apply();
	}

	rotateLeft(): void {
		this.state.rotationDeg = (this.state.rotationDeg - 90 + 360) % 360;
		this.apply();
	}

	mirror(): void {
		this.state.scaleX *= -1;
		this.apply();
	}

	flip(): void {
		this.state.scaleY *= -1;
		this.apply();
	}

	private setupPointerHandlers(): void {
		this.container.addEventListener(
			"wheel",
			(event) => {
				if (!this.mediaWidth || !this.mediaHeight) return;

				event.preventDefault();
				if (event.ctrlKey || event.metaKey) {
					if (event.deltaY > 0) {
						this.zoomOut();
					} else {
						this.zoomIn();
					}
					return;
				}

				if (!this.canPan()) return;
				this.state.panX -= event.deltaX;
				this.state.panY -= event.deltaY;
				this.apply();
			},
			{ passive: false },
		);

		this.container.addEventListener("mousedown", (event) => {
			if (!this.canPan()) return;
			this.dragging = true;
			this.dragStartX = event.clientX - this.state.panX;
			this.dragStartY = event.clientY - this.state.panY;
			this.container.classList.add("dragging");
		});

		window.addEventListener("mousemove", (event) => {
			if (!this.dragging) return;
			this.state.panX = event.clientX - this.dragStartX;
			this.state.panY = event.clientY - this.dragStartY;
			this.apply();
		});

		window.addEventListener("mouseup", () => {
			this.dragging = false;
			this.container.classList.remove("dragging");
		});
	}

	private canPan(): boolean {
		if (!this.mediaWidth || !this.mediaHeight) return false;

		const containerRect = this.container.getBoundingClientRect();
		const oriented = getOrientedSize(this.mediaWidth, this.mediaHeight, this.state.rotationDeg);
		const totalScale = (this.state.fitMode === "fit" ? this.fitScale : 1) * this.state.zoom;
		return (
			oriented.width * totalScale > containerRect.width + 1 ||
			oriented.height * totalScale > containerRect.height + 1
		);
	}

	private apply(): void {
		const containerRect = this.container.getBoundingClientRect();
		this.fitScale = getFitScale(
			containerRect.width,
			containerRect.height,
			this.mediaWidth,
			this.mediaHeight,
			this.state.rotationDeg,
		);

		const transform = buildStageTransform(this.state, this.fitScale);
		this.stage.style.transform = transform;
	}
}

class ImagePreloader {
	private readonly warmed = new Map<string, HTMLImageElement>();

	preload(paths: Array<string | null>): void {
		const nextKeys = new Set(
			paths.filter((path): path is string => typeof path === "string")
				.filter((path) => getFileExtension(path).toLowerCase() !== ".gif"),
		);

		for (const cachedPath of this.warmed.keys()) {
			if (!nextKeys.has(cachedPath)) {
				this.warmed.delete(cachedPath);
			}
		}

		for (const path of nextKeys) {
			if (this.warmed.has(path)) continue;
			const image = new Image();
			image.src = toFileUrl(path);
			if ("decode" in image) {
				void image.decode().catch(() => undefined);
			}
			this.warmed.set(path, image);
		}
	}
}

class GifPlayer {
	private context: CanvasRenderingContext2D | null = null;
	private decoder: any = null;
	private token = 0;
	private controller: GifPlaybackController | null = null;
	private loaded = false;
	private frameCount = 0;
	private renderTimeout: number | null = null;

	constructor(
		private readonly rpc: ViewerBridge,
		private readonly display: ImageDisplay,
	) {}

	isLoaded(): boolean {
		return this.loaded;
	}

	async load(filePath: string): Promise<{ width: number; height: number }> {
		this.destroy();
		this.token += 1;
		const loadToken = this.token;

		const ImageDecoderCtor = (window as typeof window & { ImageDecoder?: any }).ImageDecoder;
		if (!ImageDecoderCtor) {
			throw new Error("GIF controls are unavailable on this platform.");
		}

		const bytes = await this.rpc.request.readFileBytes({ path: filePath });
		if (!bytes) {
			throw new Error("Failed to read GIF bytes.");
		}

		const decoder = new ImageDecoderCtor({
			data: new Uint8Array(bytes),
			type: "image/gif",
		});
		await decoder.tracks.ready;
		if (loadToken !== this.token) {
			if ("close" in decoder) {
				decoder.close();
			}
			throw new Error("Stale GIF decode cancelled.");
		}

		const track = decoder.tracks.selectedTrack;
		this.frameCount = Math.max(track?.frameCount ?? 1, 1);
		this.controller = new GifPlaybackController(this.frameCount);
		this.decoder = decoder;
		this.loaded = true;

		const firstFrame = await this.decodeFrame(0, loadToken);
		this.context = this.display.prepareCanvas(firstFrame.width, firstFrame.height);
		this.display.setStageSize(firstFrame.width, firstFrame.height);
		this.drawFrame(firstFrame.frame);
		this.scheduleNextFrame(firstFrame.durationMs, loadToken);
		return { width: firstFrame.width, height: firstFrame.height };
	}

	async togglePause(): Promise<boolean> {
		if (!this.controller) return false;
		const paused = this.controller.togglePause();
		if (!paused) {
			await this.renderCurrentFrame();
		}
		return paused;
	}

	async stepForward(): Promise<void> {
		if (!this.controller) return;
		this.controller.setPaused(true);
		this.controller.stepForward();
		await this.renderCurrentFrame();
	}

	decreaseSpeed(): number {
		if (!this.controller) return 1;
		const speed = this.controller.decreaseSpeed();
		void this.renderCurrentFrame();
		return speed;
	}

	increaseSpeed(): number {
		if (!this.controller) return 1;
		const speed = this.controller.increaseSpeed();
		void this.renderCurrentFrame();
		return speed;
	}

	destroy(): void {
		this.token += 1;
		if (this.renderTimeout !== null) {
			window.clearTimeout(this.renderTimeout);
			this.renderTimeout = null;
		}

		this.loaded = false;
		this.frameCount = 0;
		this.controller = null;
		if (this.decoder && "close" in this.decoder) {
			this.decoder.close();
		}
		this.decoder = null;
		this.context = null;
	}

	private async renderCurrentFrame(): Promise<void> {
		if (!this.controller || !this.decoder) return;
		const currentToken = this.token;
		if (this.renderTimeout !== null) {
			window.clearTimeout(this.renderTimeout);
			this.renderTimeout = null;
		}

		const frameData = await this.decodeFrame(this.controller.getCurrentFrame(), currentToken);
		this.drawFrame(frameData.frame);
		this.scheduleNextFrame(frameData.durationMs, currentToken);
	}

	private async decodeFrame(frameIndex: number, token: number): Promise<{
		frame: any;
		durationMs: number;
		width: number;
		height: number;
	}> {
		if (!this.decoder) {
			throw new Error("GIF decoder is not available.");
		}

		const result = await this.decoder.decode({
			frameIndex,
			completeFramesOnly: true,
		});

		if (token !== this.token) {
			result.image.close();
			throw new Error("Stale GIF decode cancelled.");
		}

		const frame = result.image;
		const durationMicros = Number(frame.duration ?? 100_000);
		return {
			frame,
			durationMs: Math.max(20, Math.round(durationMicros / 1000)),
			width: frame.displayWidth,
			height: frame.displayHeight,
		};
	}

	private drawFrame(frame: any): void {
		if (!this.context) {
			frame.close();
			return;
		}

		this.context.clearRect(0, 0, this.context.canvas.width, this.context.canvas.height);
		this.context.drawImage(frame, 0, 0);
		frame.close();
	}

	private scheduleNextFrame(durationMs: number, token: number): void {
		if (!this.controller || this.controller.isPaused()) return;

		this.renderTimeout = window.setTimeout(async () => {
			if (!this.controller || token !== this.token) return;
			this.controller.stepForward();
			await this.renderCurrentFrame();
		}, this.controller.getDelayMs(durationMs));
	}
}

function inferExtension(file: File): string {
	if (file.name && file.name.includes(".")) {
		return getFileExtension(file.name);
	}

	if (file.type.startsWith("image/")) {
		return `.${file.type.split("/")[1] ?? "png"}`;
	}

	return ".png";
}

class QViewApp {
	private readonly electroview = new Electroview({ rpc: viewerRPC });
	private readonly display = new ImageDisplay();
	private readonly navigation = new Navigation(this.rpc);
	private readonly viewer = new ViewerController(
		this.display.getContainer(),
		this.display.getStage(),
	);
	private readonly preloader = new ImagePreloader();
	private readonly gifPlayer = new GifPlayer(this.rpc, this.display);

	private recentFiles: string[] = [];
	private fileInfoVisible = false;
	private currentFileInfo: FileInfo | null = null;
	private loadingToken = 0;
	private windowIsFullScreen = false;

	private get rpc() {
		return this.electroview.rpc!;
	}

	constructor() {
		this.setupEventListeners();
		void this.refreshRecentFiles();
		void this.syncFullScreenState();
	}

	private setupEventListeners(): void {
		document.addEventListener("keydown", (event) => {
			if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
				return;
			}

			const action = getKeyboardAction({
				key: event.key,
				ctrlKey: event.ctrlKey,
				metaKey: event.metaKey,
				altKey: event.altKey,
				platform: this.getPlatform(),
				isFullScreen: this.windowIsFullScreen,
			});
			if (!action) return;

			if (action === "paste") {
				return;
			}

			event.preventDefault();
			void this.handleKeyboardAction(action);
		});

		document.addEventListener("paste", (event) => {
			void this.handlePaste(event);
		});

		this.display.getContainer().addEventListener("dragenter", (event) => {
			event.preventDefault();
			this.display.getContainer().classList.add("drag-over");
		});
		this.display.getContainer().addEventListener("dragover", (event) => {
			event.preventDefault();
			this.display.getContainer().classList.add("drag-over");
		});
		this.display.getContainer().addEventListener("dragleave", (event) => {
			event.preventDefault();
			if (event.target === this.display.getContainer()) {
				this.display.getContainer().classList.remove("drag-over");
			}
		});
		this.display.getContainer().addEventListener("drop", (event) => {
			event.preventDefault();
			this.display.getContainer().classList.remove("drag-over");
			void this.handleDrop(event);
		});

		this.display.getContainer().addEventListener("contextmenu", (event) => {
			event.preventDefault();
			const navState = this.navigation.getContextState();
			this.display.openContextMenu(event.clientX, event.clientY, {
				hasCurrentFile: Boolean(this.navigation.getCurrentFile()),
				canGoPrevious: navState.canGoPrevious,
				canGoNext: navState.canGoNext,
				recentFiles: this.recentFiles,
			});
		});

		this.display.onContextAction((action) => {
			void this.handleContextAction(action);
		});
		this.display.onRecentClick((path) => {
			void this.openResolvedPath(path);
		});
	}

	private async handleKeyboardAction(action: ReturnType<typeof getKeyboardAction>): Promise<void> {
		switch (action) {
			case "next":
				return this.loadNavigationTarget(this.navigation.goNext());
			case "previous":
				return this.loadNavigationTarget(this.navigation.goPrevious());
			case "first":
				return this.loadNavigationTarget(this.navigation.goFirst());
			case "last":
				return this.loadNavigationTarget(this.navigation.goLast());
			case "zoomIn":
				this.viewer.zoomIn();
				return;
			case "zoomOut":
				this.viewer.zoomOut();
				return;
			case "resetZoom":
				this.viewer.fitToWindow();
				return;
			case "actualSize":
				this.viewer.setActualSize();
				return;
			case "rotateRight":
				this.viewer.rotateRight();
				return;
			case "rotateLeft":
				this.viewer.rotateLeft();
				return;
			case "mirror":
				this.viewer.mirror();
				return;
			case "flip":
				this.viewer.flip();
				return;
			case "toggleFullscreen":
				this.windowIsFullScreen = await this.rpc.request.toggleFullScreen({});
				return;
			case "exitFullscreen":
				await this.rpc.request.setFullScreen({ enabled: false });
				this.windowIsFullScreen = false;
				return;
			case "openFile":
				await this.openFile();
				return;
			case "newWindow":
				await this.rpc.request.createNewWindow({});
				return;
			case "togglePause":
				if (this.gifPlayer.isLoaded()) {
					await this.gifPlayer.togglePause();
				}
				return;
			case "nextFrame":
				if (this.gifPlayer.isLoaded()) {
					await this.gifPlayer.stepForward();
				}
				return;
			case "decreaseSpeed":
				if (this.gifPlayer.isLoaded()) {
					this.gifPlayer.decreaseSpeed();
				}
				return;
			case "increaseSpeed":
				if (this.gifPlayer.isLoaded()) {
					this.gifPlayer.increaseSpeed();
				}
				return;
			case "toggleFileInfo":
				this.toggleFileInfo();
				return;
			case "paste":
				return;
			case null:
				return;
		}
	}

	private async handleContextAction(action: ContextAction): Promise<void> {
		switch (action) {
			case "open":
				await this.openFile();
				break;
			case "previous":
				await this.loadNavigationTarget(this.navigation.goPrevious());
				break;
			case "next":
				await this.loadNavigationTarget(this.navigation.goNext());
				break;
			case "actual-size":
				this.viewer.setActualSize();
				break;
			case "fit":
				this.viewer.fitToWindow();
				break;
			case "toggle-fullscreen":
				this.windowIsFullScreen = await this.rpc.request.toggleFullScreen({});
				break;
			case "rotate-left":
				this.viewer.rotateLeft();
				break;
			case "rotate-right":
				this.viewer.rotateRight();
				break;
			case "mirror":
				this.viewer.mirror();
				break;
			case "flip":
				this.viewer.flip();
				break;
			case "toggle-file-info":
				this.toggleFileInfo();
				break;
			case "clear-recents":
				await this.rpc.request.clearRecentFiles({});
				await this.refreshRecentFiles();
				break;
		}
	}

	private async openFile(): Promise<void> {
		const filePath = await this.rpc.request.showOpenDialog({});
		if (filePath) {
			await this.loadImage(filePath);
		}
	}

	private async loadNavigationTarget(path: string | null): Promise<void> {
		if (path) {
			await this.loadImage(path);
		}
	}

	private async openResolvedPath(rawPath: string): Promise<void> {
		const result = await this.rpc.request.openPath({ path: rawPath });
		if (!result.success) {
			this.display.showError(result.error);
			await this.refreshRecentFiles();
			return;
		}

		await this.loadImage(result.path);
	}

	private async loadImage(filePath: string): Promise<void> {
		const loadToken = ++this.loadingToken;
		this.display.showLoading();
		this.display.hideError();
		this.gifPlayer.destroy();

		try {
			const pendingNavigation = await this.navigation.resolveTarget(filePath);

			let dimensions: { width: number; height: number };
			if (getFileExtension(filePath).toLowerCase() === ".gif") {
				dimensions = await this.gifPlayer.load(filePath);
			} else {
				dimensions = await this.display.showStaticImage(filePath);
			}

			if (loadToken !== this.loadingToken) {
				return;
			}

			this.navigation.commitTarget(pendingNavigation);
			this.display.setStageSize(dimensions.width, dimensions.height);
			this.viewer.setMediaSize(dimensions.width, dimensions.height);
			this.display.hideLoading();

			await this.rpc.request.setTitle({
				title: `${APP_TITLE_PREFIX} - ${getFilename(filePath)}`,
			});
			await this.updateFileInfo(filePath, dimensions);
			this.recentFiles = await this.rpc.request.addRecentFile({ path: filePath });
			this.preloadNeighbors();
			this.rpc.send.fileLoaded({ path: filePath, success: true });
		} catch (error) {
			if (loadToken !== this.loadingToken) {
				return;
			}

			console.error("Error loading image:", error);
			this.display.showError(error instanceof Error ? error.message : "Failed to load image");
			this.rpc.send.error({
				message: error instanceof Error ? error.message : "Failed to load image",
			});
		}
	}

	private preloadNeighbors(): void {
		const neighbors = this.navigation.getNeighbors();
		this.preloader.preload([neighbors.previous, neighbors.next]);
	}

	private async updateFileInfo(
		filePath: string,
		dimensions: { width: number; height: number },
	): Promise<void> {
		const fileInfo = await this.rpc.request.getFileInfo({ path: filePath });
		if (!fileInfo) return;

		this.currentFileInfo = {
			name: fileInfo.name,
			size: fileInfo.size,
			dimensions: `${dimensions.width}×${dimensions.height}`,
		};

		if (this.fileInfoVisible) {
			this.display.showFileInfo(this.currentFileInfo);
		}
	}

	private toggleFileInfo(): void {
		if (this.fileInfoVisible) {
			this.fileInfoVisible = false;
			this.display.hideFileInfo();
			return;
		}

		if (!this.currentFileInfo) return;
		this.fileInfoVisible = true;
		this.display.showFileInfo(this.currentFileInfo);
	}

	private async refreshRecentFiles(): Promise<void> {
		this.recentFiles = await this.rpc.request.getRecentFiles({});
	}

	private async syncFullScreenState(): Promise<void> {
		this.windowIsFullScreen = await this.rpc.request.isFullScreen({});
	}

	private async handleDrop(event: DragEvent): Promise<void> {
		const files = Array.from(event.dataTransfer?.files ?? []);
		const file = files[0];
		if (!file) {
			this.display.showError("Drop a supported image file.");
			return;
		}

		const nativePath = getNativeFilePath(file);
		if (nativePath) {
			await this.openResolvedPath(nativePath);
			return;
		}

		if (!canHandleDroppedFile(file)) {
			this.display.showError("Drop a supported image file.");
			return;
		}

		const buffer = await file.arrayBuffer();
		const result = await this.rpc.request.writeTempImage({
			bytes: Array.from(new Uint8Array(buffer)),
			extensionHint: inferExtension(file),
		});

		if (!result.success) {
			this.display.showError(result.error);
			return;
		}

		await this.loadImage(result.path);
	}

	private async handlePaste(event: ClipboardEvent): Promise<void> {
		const items = Array.from(event.clipboardData?.items ?? []);
		const imageItem = items.find((item) => item.type.startsWith("image/"));
		if (!imageItem) {
			return;
		}

		event.preventDefault();
		const file = imageItem.getAsFile();
		if (!file) {
			this.display.showError("Clipboard does not contain a readable image.");
			return;
		}

		const buffer = await file.arrayBuffer();
		const result = await this.rpc.request.writeTempImage({
			bytes: Array.from(new Uint8Array(buffer)),
			extensionHint: inferExtension(file),
		});

		if (!result.success) {
			this.display.showError(result.error);
			return;
		}

		await this.loadImage(result.path);
	}
	private getPlatform(): KeyboardPlatform {
		const userAgent = navigator.userAgent.toLowerCase();
		if (userAgent.includes("mac")) return "mac";
		if (userAgent.includes("win")) return "windows";
		return "linux";
	}
}

document.addEventListener("DOMContentLoaded", () => {
	new QViewApp();
});
