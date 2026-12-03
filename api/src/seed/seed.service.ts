import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Clock } from '../common/clock.js';
import { resolveSeedAnchor } from '../common/library-time.js';
import { LibraryStore } from '../store/library-store.js';
import { seedLibrary } from './seed-data.js';

/** Loads the example data when the application starts. */
@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    private readonly store: LibraryStore,
    private readonly clock: Clock,
  ) {}

  onApplicationBootstrap(): void {
    if (this.store.books.size > 0) return;
    const anchor = resolveSeedAnchor(process.env.SEED_ANCHOR_DATE, this.clock.now());
    seedLibrary(this.store, anchor);
    this.logger.log(`Dados de exemplo carregados com a data âncora ${anchor}.`);
  }
}
