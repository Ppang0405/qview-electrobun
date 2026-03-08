import { describe, expect, test } from "bun:test";
import { getContainingDirectory } from "../src/bun/pathUtils";

describe("bun path utils", () => {
	test("keeps the root directory for root-level files", () => {
		expect(getContainingDirectory("/image.jpg")).toBe("/");
	});

	test("returns the containing directory for nested files", () => {
		expect(getContainingDirectory("/tmp/gallery/image.jpg")).toBe("/tmp/gallery");
	});
});
