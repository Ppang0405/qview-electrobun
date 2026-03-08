import { describe, expect, test } from "bun:test";
import { isImageFile, toFileUrl } from "../src/shared/utils";

describe("shared utils", () => {
	test("treats supported image extensions case-insensitively", () => {
		expect(isImageFile("/tmp/photo.Jpg")).toBe(true);
		expect(isImageFile("/tmp/scan.PnG")).toBe(true);
		expect(isImageFile("/tmp/readme.txt")).toBe(false);
	});

	test("encodes reserved path characters in file URLs", () => {
		expect(toFileUrl("/tmp/cat#1?.jpg")).toBe("file:///tmp/cat%231%3F.jpg");
		expect(toFileUrl("C:\\Users\\me\\cat#1?.jpg")).toBe(
			"file:///C:/Users/me/cat%231%3F.jpg",
		);
	});
});
