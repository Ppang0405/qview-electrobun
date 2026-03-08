export class GifPlaybackController {
	private paused = false;
	private speed = 1;
	private currentFrame = 0;
	private readonly frameCount: number;

	constructor(frameCount: number) {
		this.frameCount = Math.max(frameCount, 1);
	}

	isPaused(): boolean {
		return this.paused;
	}

	getSpeed(): number {
		return this.speed;
	}

	getCurrentFrame(): number {
		return this.currentFrame;
	}

	togglePause(): boolean {
		this.paused = !this.paused;
		return this.paused;
	}

	setPaused(paused: boolean): void {
		this.paused = paused;
	}

	stepForward(): number {
		this.currentFrame = (this.currentFrame + 1) % this.frameCount;
		return this.currentFrame;
	}

	setCurrentFrame(frameIndex: number): void {
		this.currentFrame = ((frameIndex % this.frameCount) + this.frameCount) % this.frameCount;
	}

	decreaseSpeed(): number {
		this.speed = Math.max(0.1, this.speed - 0.25);
		return this.speed;
	}

	increaseSpeed(): number {
		this.speed = Math.min(10, this.speed + 0.25);
		return this.speed;
	}

	getDelayMs(frameDurationMs: number): number {
		const duration = frameDurationMs > 0 ? frameDurationMs : 100;
		return Math.max(20, Math.round(duration / this.speed));
	}
}
