/**
 * Shared Utility Functions
 */

import { IMAGE_EXTENSIONS } from "./types";

/**
 * Check if a file is an image based on its extension
 */
export function isImageFile(filename: string): boolean {
	const extIndex = filename.lastIndexOf(".");
	if (extIndex === -1) return false;

	const ext = filename.substring(extIndex).toLowerCase();
	return IMAGE_EXTENSIONS.some((entry) => entry.toLowerCase() === ext);
}

/**
 * Get file extension from path
 */
export function getFileExtension(path: string): string {
	const extIndex = path.lastIndexOf(".");
	return extIndex === -1 ? "" : path.substring(extIndex);
}

/**
 * Get filename from path
 */
export function getFilename(path: string): string {
	const normalized = path.replaceAll("\\", "/");
	const slashIndex = normalized.lastIndexOf("/");
	return slashIndex === -1 ? normalized : normalized.substring(slashIndex + 1);
}

/**
 * Convert a local file path to a file:// URL.
 */
export function toFileUrl(path: string): string {
	const normalizedPath = path.replaceAll("\\", "/");
	const encodedPath = normalizedPath
		.split("/")
		.map((segment, index) => {
			if (normalizedPath.startsWith("/") && index === 0) {
				return "";
			}

			if (index === 0 && /^[A-Za-z]:$/.test(segment)) {
				return segment;
			}

			return encodeURIComponent(segment);
		})
		.join("/");

	return normalizedPath.startsWith("/")
		? `file://${encodedPath}`
		: `file:///${encodedPath}`;
}

/**
 * Format file size for display
 */
export function formatFileSize(bytes: number): string {
	const units = ["B", "KB", "MB", "GB"];
	let size = bytes;
	let unitIndex = 0;

	while (size >= 1024 && unitIndex < units.length - 1) {
		size /= 1024;
		unitIndex++;
	}

	return `${size.toFixed(1)} ${units[unitIndex]}`;
}

/**
 * Format date for display
 */
export function formatDate(timestamp: number): string {
	return new Date(timestamp).toLocaleString();
}


