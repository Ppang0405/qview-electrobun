import { describe, expect, test } from "bun:test";
import { canHandleDroppedFile, getNativeFilePath } from "../src/mainview/fileInput";

describe("file input helpers", () => {
	test("accepts dropped files that expose a native path even without MIME metadata", () => {
		const file = {
			type: "",
			path: "/tmp/photo.jpg",
		};

		expect(getNativeFilePath(file)).toBe("/tmp/photo.jpg");
		expect(canHandleDroppedFile(file)).toBe(true);
	});

	test("rejects dropped files that have neither a native path nor an image MIME type", () => {
		expect(
			canHandleDroppedFile({
				type: "text/plain",
			}),
		).toBe(false);
	});
});
