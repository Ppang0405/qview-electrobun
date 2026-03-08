import { describe, expect, test } from "bun:test";
import { Navigation } from "../src/mainview/navigation";

describe("navigation", () => {
	test("keeps the current file until a resolved target is committed", async () => {
		const files = ["/tmp/a.jpg", "/tmp/b.jpg", "/tmp/c.jpg"];
		const navigation = new Navigation({
			request: {
				getDirectory: async ({ path }) => path.slice(0, path.lastIndexOf("/")),
				getImageFiles: async () => files,
			},
		});

		const firstTarget = await navigation.resolveTarget("/tmp/a.jpg");
		navigation.commitTarget(firstTarget);
		expect(navigation.getCurrentFile()).toBe("/tmp/a.jpg");

		const nextTarget = await navigation.resolveTarget("/tmp/b.jpg");
		expect(navigation.getCurrentFile()).toBe("/tmp/a.jpg");
		expect(navigation.getNeighbors()).toEqual({
			previous: null,
			next: "/tmp/b.jpg",
		});

		navigation.commitTarget(nextTarget);
		expect(navigation.getCurrentFile()).toBe("/tmp/b.jpg");
		expect(navigation.getNeighbors()).toEqual({
			previous: "/tmp/a.jpg",
			next: "/tmp/c.jpg",
		});
	});
});
