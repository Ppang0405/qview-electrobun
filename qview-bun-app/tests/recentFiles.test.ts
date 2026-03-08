import { describe, expect, test } from "bun:test";
import { addRecentFileEntry, normalizeRecentFiles } from "../src/shared/recentFiles";

describe("recent files", () => {
	test("normalizes duplicates and unsupported entries", () => {
		expect(
			normalizeRecentFiles([
				"/tmp/a.jpg",
				"/tmp/a.jpg",
				"/tmp/not-image.txt",
				"/tmp/b.PNG",
			]),
		).toEqual(["/tmp/a.jpg", "/tmp/b.PNG"]);
	});

	test("moves reopened files to the front", () => {
		expect(
			addRecentFileEntry(
				["/tmp/one.jpg", "/tmp/two.png", "/tmp/three.gif"],
				"/tmp/two.png",
			),
		).toEqual(["/tmp/two.png", "/tmp/one.jpg", "/tmp/three.gif"]);
	});
});
