import { Global, Module } from '@nestjs/common';
import { Clock, SystemClock } from '../common/clock.js';
import { LibraryStore } from './library-store.js';

@Global()
@Module({
  providers: [LibraryStore, { provide: Clock, useClass: SystemClock }],
  exports: [LibraryStore, Clock],
})
export class StoreModule {}
