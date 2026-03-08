import { dirname, normalize, resolve } from "node:path";

export function normalizeLocalPath(filePath: string): string {
	const withoutProtocol = filePath.startsWith("file://")
		? decodeURI(filePath.replace(/^file:\/\//, ""))
		: filePath;

	return normalize(resolve(withoutProtocol));
}

export function getContainingDirectory(filePath: string): string {
	return dirname(normalizeLocalPath(filePath));
}
