class Queue {
	private _pending = 0;
	private _concurrency = Infinity;
	private _queue: Array<{
		fn: () => Promise<any> | any;
		resolve: (v: any) => void;
		reject: (e: any) => void;
	}> = [];

	setConcurrency(concurrency: number) {
		this._concurrency = concurrency;
		void this._next();
	}

	push<T>(fn: () => Promise<T> | T): Promise<T> {
		return new Promise((resolve, reject) => {
			this._queue.push({ fn, resolve, reject });
			void this._next();
		});
	}

	private async _next(): Promise<boolean> {
		if (this._pending >= this._concurrency) return false;

		const job = this._queue.shift();
		if (!job) return false;

		this._pending++;

		try {
			job.resolve(await job.fn());
		} catch (err) {
			job.reject(err);
		}

		this._pending--;
		void this._next();
		return true;
	}
}

export = Queue;
