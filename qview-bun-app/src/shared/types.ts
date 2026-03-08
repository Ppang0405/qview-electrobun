/**
 * RPC Schema Types for qView
 * Defines the communication contract between main and webview processes
 */

import type { RPCSchema } from "electrobun/view";

/**
 * Complete RPC Schema for qView Image Viewer
 */
export type ViewerRPC = {
	/**
	 * Main Process (Bun) - Handlers running in Node/Bun context
	 */
	bun: RPCSchema<{
		/**
		 * Request/Response - Two-way communication with return values
		 */
		requests: {
			/**
			 * Get all image files in a directory
			 */
			getImageFiles: {
				params: { dir: string };
				response: string[];
			};

			/**
			 * Get directory path from file path
			 */
			getDirectory: {
				params: { path: string };
				response: string;
			};

			/**
			 * Check if file exists
			 */
			fileExists: {
				params: { path: string };
				response: boolean;
			};

			/**
			 * Get file metadata
			 */
			getFileInfo: {
				params: { path: string };
				response: {
					name: string;
					size: number;
					modified: number;
				} | null;
			};

			/**
			 * Validate and normalize an image path before opening it.
			 */
			openPath: {
				params: { path: string };
				response: { success: true; path: string } | { success: false; error: string };
			};

			/**
			 * Toggle full screen mode
			 */
			toggleFullScreen: {
				params: {};
				response: boolean;
			};

			/**
			 * Set full screen mode
			 */
			setFullScreen: {
				params: { enabled: boolean };
				response: void;
			};

			/**
			 * Check if in full screen
			 */
			isFullScreen: {
				params: {};
				response: boolean;
			};

			/**
			 * Show open file dialog
			 */
			showOpenDialog: {
				params: {};
				response: string | null;
			};

			/**
			 * Create new window
			 */
			createNewWindow: {
				params: {};
				response: void;
			};

			/**
			 * Get recently opened image paths.
			 */
			getRecentFiles: {
				params: {};
				response: string[];
			};

			/**
			 * Add a path to the recent-files list.
			 */
			addRecentFile: {
				params: { path: string };
				response: string[];
			};

			/**
			 * Clear recently opened files.
			 */
			clearRecentFiles: {
				params: {};
				response: void;
			};

			/**
			 * Read a local file into bytes.
			 */
			readFileBytes: {
				params: { path: string };
				response: number[] | null;
			};

			/**
			 * Persist bytes to a temp image file and return its path.
			 */
			writeTempImage: {
				params: { bytes: number[]; extensionHint?: string };
				response: { success: true; path: string } | { success: false; error: string };
			};

			/**
			 * Set window title
			 */
			setTitle: {
				params: { title: string };
				response: void;
			};
		};

		/**
		 * Messages - One-way communication (fire and forget)
		 */
		messages: {
			/**
			 * Log to console from main process
			 */
			log: {
				level: "info" | "warn" | "error";
				message: string;
			};

			/**
			 * Notify that file was loaded
			 */
			fileLoaded: {
				path: string;
				success: boolean;
			};

			/**
			 * Notify of error
			 */
			error: {
				message: string;
				details?: string;
			};
		};
	}>;

	/**
	 * Webview Process - Handlers running in browser context
	 */
	webview: RPCSchema<{
		/**
		 * Request/Response - Two-way communication
		 */
		requests: {};

		/**
		 * Messages - One-way communication
		 */
		messages: {
			/**
			 * Show loading state
			 */
			showLoading: {};

			/**
			 * Hide loading state
			 */
			hideLoading: {};

			/**
			 * Show error message
			 */
			showError: {
				message: string;
			};

			/**
			 * Clear error message
			 */
			clearError: {};
		};
	}>;
};

/**
 * Supported image file extensions
 */
export const IMAGE_EXTENSIONS = [
	".jpg",
	".jpeg",
	".png",
	".gif",
	".webp",
	".bmp",
] as const;

/**
 * Image file types
 */
export type ImageExtension = (typeof IMAGE_EXTENSIONS)[number];
