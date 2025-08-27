import { EventEmitter } from 'events';

class EventBuffer {
	private _buffer: any[] = [];
	private _collecter: (...args: any[]) => void;

	constructor(
		private _emitter: EventEmitter,
		private _event: string,
	) {
		this._collecter = (...args: any[]) => {
			this._buffer.push(args);
		};
		this._emitter.on(_event, this._collecter);
	}

	condense(): any[] {
		this._emitter.off(this._event, this._collecter);
		return this._buffer;
	}
}

export = EventBuffer;
