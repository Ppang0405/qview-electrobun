export type NativeFileLike = Pick<File, "type"> & {
	path?: string;
};

export function getNativeFilePath(file: NativeFileLike): string | null {
	const maybePath = file.path;
	return typeof maybePath === "string" && maybePath.length > 0 ? maybePath : null;
}

export function canHandleDroppedFile(file: NativeFileLike): boolean {
	return getNativeFilePath(file) !== null || file.type.startsWith("image/");
}
