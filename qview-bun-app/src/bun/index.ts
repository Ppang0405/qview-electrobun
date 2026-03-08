/**
 * qView - Main Process Entry Point
 * Fast, minimal image viewer built with Electrobun
 */

import { BrowserView, BrowserWindow, Utils } from "electrobun/bun";
import type { ViewerRPC } from "../shared/types";
import {
	APP_NAME,
	APP_TITLE_PREFIX,
	DEFAULT_WINDOW_HEIGHT,
	DEFAULT_WINDOW_WIDTH,
	MAX_REQUEST_TIME,
	RECENT_FILES_FILENAME,
} from "../shared/constants";
import { IMAGE_EXTENSIONS } from "../shared/types";
import { addRecentFileEntry, normalizeRecentFiles } from "../shared/recentFiles";
import { getFilename, isImageFile } from "../shared/utils";
import { getContainingDirectory, normalizeLocalPath } from "./pathUtils";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type OpenPathResult = { success: true; path: string } | { success: false; error: string };
type WriteTempImageResult = { success: true; path: string } | { success: false; error: string };

class FileHandler {
	getImageFiles(dirPath: string): string[] {
		try {
			const files = readdirSync(dirPath, { withFileTypes: true })
				.filter((entry) => entry.isFile())
				.map((entry) => join(dirPath, entry.name))
				.filter((filePath) => isImageFile(filePath))
				.sort((left, right) => left.localeCompare(right));

			return files;
		} catch (error) {
			console.error("Error reading directory:", error);
			return [];
		}
	}

	getDirectory(filePath: string): string {
		return getContainingDirectory(filePath);
	}

	fileExists(filePath: string): boolean {
		return existsSync(this.normalizePath(filePath));
	}

	getFileInfo(filePath: string): { name: string; size: number; modified: number } | null {
		try {
			const normalizedPath = this.normalizePath(filePath);
			if (!existsSync(normalizedPath)) {
				return null;
			}

			const stats = statSync(normalizedPath);
			return {
				name: getFilename(normalizedPath),
				size: stats.size,
				modified: stats.mtimeMs,
			};
		} catch (error) {
			console.error("Error getting file info:", error);
			return null;
		}
	}

	openPath(filePath: string): OpenPathResult {
		try {
			const normalizedPath = this.normalizePath(filePath);

			if (!existsSync(normalizedPath)) {
				return { success: false, error: "File does not exist." };
			}

			if (!isImageFile(normalizedPath)) {
				return { success: false, error: "Unsupported image format." };
			}

			return { success: true, path: normalizedPath };
		} catch (error) {
			console.error("Error validating path:", error);
			return { success: false, error: "Failed to validate path." };
		}
	}

	readFileBytes(filePath: string): number[] | null {
		try {
			const normalizedPath = this.normalizePath(filePath);
			if (!existsSync(normalizedPath) || !isImageFile(normalizedPath)) {
				return null;
			}

			const bytes = readFileSync(normalizedPath);
			return Array.from(bytes);
		} catch (error) {
			console.error("Error reading file bytes:", error);
			return null;
		}
	}
	normalizePath(filePath: string): string {
		return normalizeLocalPath(filePath);
	}
}

class RecentFilesStore {
	private readonly storagePath: string;
	private entries: string[] = [];

	constructor(private readonly fileHandler: FileHandler) {
		this.storagePath = join(Utils.paths.userData, RECENT_FILES_FILENAME);
		this.ensureDirectory();
		this.entries = this.load();
	}

	getAll(): string[] {
		const pruned = normalizeRecentFiles(
			this.entries.filter((entry) => this.fileHandler.fileExists(entry)),
		);

		if (pruned.length !== this.entries.length) {
			this.entries = pruned;
			this.save();
		}

		return [...this.entries];
	}

	add(path: string): string[] {
		this.entries = addRecentFileEntry(this.getAll(), path);
		this.save();
		return [...this.entries];
	}

	clear(): void {
		this.entries = [];
		this.save();
	}

	private load(): string[] {
		try {
			if (!existsSync(this.storagePath)) {
				return [];
			}

			const parsed = JSON.parse(readFileSync(this.storagePath, "utf8")) as unknown;
			return Array.isArray(parsed) ? normalizeRecentFiles(parsed.filter((item): item is string => typeof item === "string")) : [];
		} catch (error) {
			console.error("Error loading recent files:", error);
			return [];
		}
	}

	private save(): void {
		writeFileSync(this.storagePath, JSON.stringify(this.entries, null, 2));
	}

	private ensureDirectory(): void {
		mkdirSync(Utils.paths.userData, { recursive: true });
	}
}

class TempImageStore {
	private readonly directory: string;

	constructor() {
		this.directory = join(Utils.paths.userData, "temp-images");
		mkdirSync(this.directory, { recursive: true });
	}

	write(bytes: number[], extensionHint?: string): WriteTempImageResult {
		try {
			if (bytes.length === 0) {
				return { success: false, error: "No image bytes provided." };
			}

			const extension = this.normalizeExtension(extensionHint);
			const path = join(
				this.directory,
				`${Date.now()}-${crypto.randomUUID()}${extension}`,
			);

			writeFileSync(path, new Uint8Array(bytes));
			return { success: true, path };
		} catch (error) {
			console.error("Error writing temp image:", error);
			return { success: false, error: "Failed to write temp image." };
		}
	}

	private normalizeExtension(extensionHint?: string): string {
		const normalized = (extensionHint ?? ".png").trim().toLowerCase();
		const withDot = normalized.startsWith(".") ? normalized : `.${normalized}`;

		return IMAGE_EXTENSIONS.some((entry) => entry.toLowerCase() === withDot) ? withDot : ".png";
	}
}

class WindowManager {
	private readonly mainWindow: BrowserWindow;

	constructor() {
		this.mainWindow = this.createWindow();
		this.mainWindow.on("close", () => {
			console.log(`${APP_NAME} window closed`);
		});
	}

	getWindow(): BrowserWindow {
		return this.mainWindow;
	}

	setTitle(title: string): void {
		this.mainWindow.setTitle(title);
	}

	toggleFullScreen(): boolean {
		const enabled = !this.mainWindow.isFullScreen();
		this.mainWindow.setFullScreen(enabled);
		return enabled;
	}

	setFullScreen(enabled: boolean): void {
		this.mainWindow.setFullScreen(enabled);
	}

	isFullScreen(): boolean {
		return this.mainWindow.isFullScreen();
	}

	createNewWindow(): void {
		const newWindow = this.createWindow();
		(newWindow as BrowserWindow & { rpc?: unknown }).rpc = (
			this.mainWindow as BrowserWindow & { rpc?: unknown }
		).rpc;
	}

	private createWindow(): BrowserWindow {
		return new BrowserWindow({
			title: APP_NAME,
			url: "views://mainview/index.html",
			frame: {
				x: 0,
				y: 0,
				width: DEFAULT_WINDOW_WIDTH,
				height: DEFAULT_WINDOW_HEIGHT,
			},
			titleBarStyle: "default",
		});
	}
}

const fileHandler = new FileHandler();
const recentFiles = new RecentFilesStore(fileHandler);
const tempImageStore = new TempImageStore();
const windowManager = new WindowManager();

const viewerRPC = BrowserView.defineRPC<ViewerRPC>({
	maxRequestTime: MAX_REQUEST_TIME,
	handlers: {
		requests: {
			getImageFiles: async ({ dir }) => fileHandler.getImageFiles(dir),
			getDirectory: async ({ path }) => fileHandler.getDirectory(path),
			fileExists: async ({ path }) => fileHandler.fileExists(path),
			getFileInfo: async ({ path }) => fileHandler.getFileInfo(path),
			openPath: async ({ path }) => fileHandler.openPath(path),
			toggleFullScreen: async () => windowManager.toggleFullScreen(),
			setFullScreen: async ({ enabled }) => {
				windowManager.setFullScreen(enabled);
			},
			isFullScreen: async () => windowManager.isFullScreen(),
			showOpenDialog: async () => {
				const chosenPaths = await Utils.openFileDialog({
					startingFolder: Utils.paths.home,
					allowedFileTypes: "jpg,jpeg,png,gif,webp,bmp",
					canChooseFiles: true,
					canChooseDirectory: false,
					allowsMultipleSelection: false,
				});
				const selected = chosenPaths[0];
				if (!selected) return null;

				const result = fileHandler.openPath(selected);
				return result.success ? result.path : null;
			},
			createNewWindow: async () => {
				windowManager.createNewWindow();
			},
			getRecentFiles: async () => recentFiles.getAll(),
			addRecentFile: async ({ path }) => recentFiles.add(path),
			clearRecentFiles: async () => {
				recentFiles.clear();
			},
			readFileBytes: async ({ path }) => fileHandler.readFileBytes(path),
			writeTempImage: async ({ bytes, extensionHint }) =>
				tempImageStore.write(bytes, extensionHint),
			setTitle: async ({ title }) => {
				windowManager.setTitle(title);
			},
		},
		messages: {
			log: ({ level, message }) => {
				const formatted = `[qView] ${message}`;
				if (level === "warn") {
					console.warn(formatted);
					return;
				}

				if (level === "error") {
					console.error(formatted);
					return;
				}

				console.log(formatted);
			},
			fileLoaded: ({ path, success }) => {
				console.log(`[qView] File loaded: ${path} - Success: ${success}`);
			},
			error: ({ message, details }) => {
				console.error(`[qView] ${message}`, details || "");
			},
		},
	},
});

(windowManager.getWindow() as BrowserWindow & { rpc?: unknown }).rpc = viewerRPC;
windowManager.setTitle(APP_TITLE_PREFIX);

console.log(`${APP_NAME} started!`);
console.log(`Supported formats: ${IMAGE_EXTENSIONS.map((entry) => entry.toLowerCase()).join(", ")}`);
