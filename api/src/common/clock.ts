import { Injectable } from '@nestjs/common';
import { LibraryDay, todayInLibrary } from './library-time.js';

/** Source of the current instant, injectable so tests can freeze time. */
export abstract class Clock {
  abstract now(): Date;

  today(): LibraryDay {
    return todayInLibrary(this.now());
  }

  nowIso(): string {
    return this.now().toISOString();
  }
}

@Injectable()
export class SystemClock extends Clock {
  now(): Date {
    return new Date();
  }
}

export class FixedClock extends Clock {
  private current: Date;

  constructor(start: Date | string) {
    super();
    this.current = new Date(start);
  }

  now(): Date {
    return new Date(this.current.getTime());
  }

  set(instant: Date | string): void {
    this.current = new Date(instant);
  }

  advanceDays(days: number): void {
    this.current = new Date(this.current.getTime() + days * 86_400_000);
  }
}
