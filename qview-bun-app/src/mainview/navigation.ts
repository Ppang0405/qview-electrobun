export type NavigationBridge = {
	request: {
		getDirectory(params: { path: string }): Promise<string>;
		getImageFiles(params: { dir: string }): Promise<string[]>;
	};
};

export type ResolvedNavigationTarget = {
	allFiles: string[];
	currentFileIndex: number;
	currentFile: string;
};

export class Navigation {
	private currentFileIndex = -1;
	private allFiles: string[] = [];
	private currentFile: string | null = null;

	constructor(private readonly rpc: NavigationBridge) {}

	async resolveTarget(filePath: string): Promise<ResolvedNavigationTarget> {
		const dirPath = await this.rpc.request.getDirectory({ path: filePath });
		const files = await this.rpc.request.getImageFiles({ dir: dirPath });
		return {
			allFiles: files,
			currentFileIndex: files.indexOf(filePath),
			currentFile: filePath,
		};
	}

	commitTarget(target: ResolvedNavigationTarget): void {
		this.allFiles = target.allFiles;
		this.currentFileIndex = target.currentFileIndex;
		this.currentFile = target.currentFile;
	}

	getCurrentFile(): string | null {
		return this.currentFile;
	}

	getNeighbors(): { previous: string | null; next: string | null } {
		return {
			previous: this.currentFileIndex > 0 ? this.allFiles[this.currentFileIndex - 1] ?? null : null,
			next:
				this.currentFileIndex >= 0 && this.currentFileIndex < this.allFiles.length - 1
					? this.allFiles[this.currentFileIndex + 1] ?? null
					: null,
		};
	}

	getContextState(): { canGoPrevious: boolean; canGoNext: boolean } {
		return {
			canGoPrevious: this.currentFileIndex > 0,
			canGoNext: this.currentFileIndex >= 0 && this.currentFileIndex < this.allFiles.length - 1,
		};
	}

	goNext(): string | null {
		if (this.currentFileIndex >= this.allFiles.length - 1) return null;
		this.currentFileIndex += 1;
		this.currentFile = this.allFiles[this.currentFileIndex] ?? null;
		return this.currentFile;
	}

	goPrevious(): string | null {
		if (this.currentFileIndex <= 0) return null;
		this.currentFileIndex -= 1;
		this.currentFile = this.allFiles[this.currentFileIndex] ?? null;
		return this.currentFile;
	}

	goFirst(): string | null {
		if (this.allFiles.length === 0) return null;
		this.currentFileIndex = 0;
		this.currentFile = this.allFiles[0] ?? null;
		return this.currentFile;
	}

	goLast(): string | null {
		if (this.allFiles.length === 0) return null;
		this.currentFileIndex = this.allFiles.length - 1;
		this.currentFile = this.allFiles[this.currentFileIndex] ?? null;
		return this.currentFile;
	}
}
