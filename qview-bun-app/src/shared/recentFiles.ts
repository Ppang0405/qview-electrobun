import { isImageFile } from "./utils";

export const MAX_RECENT_FILES = 20;

export function normalizeRecentFiles(paths: string[]): string[] {
	const seen = new Set<string>();
	const normalized: string[] = [];

	for (const path of paths) {
		if (!path || seen.has(path) || !isImageFile(path)) {
			continue;
		}

		seen.add(path);
		normalized.push(path);

		if (normalized.length >= MAX_RECENT_FILES) {
			break;
		}
	}

	return normalized;
}

export function addRecentFileEntry(existing: string[], path: string): string[] {
	return normalizeRecentFiles([path, ...existing.filter((entry) => entry !== path)]);
}
