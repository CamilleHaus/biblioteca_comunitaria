import 'reflect-metadata';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { Clock, FixedClock } from '../src/common/clock.js';
import { LibraryStore } from '../src/store/library-store.js';
import { TEST_NOW } from '../src/testing/context.js';

export interface TestApp {
  app: INestApplication;
  store: LibraryStore;
  clock: FixedClock;
  server: () => ReturnType<INestApplication['getHttpServer']>;
}

/** Boots the full application with a frozen clock (Monday 2027-01-04, 12:00 in Brasília). */
export async function createTestApp(options: { empty?: boolean } = {}): Promise<TestApp> {
  const clock = new FixedClock(TEST_NOW);
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(Clock)
    .useValue(clock)
    .compile();
  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  const store = app.get(LibraryStore);
  if (options.empty) store.reset();
  return { app, store, clock, server: () => app.getHttpServer() };
}
