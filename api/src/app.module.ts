import { Module } from '@nestjs/common';
import { BooksModule } from './books/books.module.js';
import { HealthController } from './health.controller.js';
import { ReadersModule } from './readers/readers.module.js';
import { StoreModule } from './store/store.module.js';

@Module({
  imports: [StoreModule, BooksModule, ReadersModule],
  controllers: [HealthController],
})
export class AppModule {}
