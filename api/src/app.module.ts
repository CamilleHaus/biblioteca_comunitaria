import { Module } from '@nestjs/common';
import { BooksModule } from './books/books.module.js';
import { HealthController } from './health.controller.js';
import { LoansModule } from './loans/loans.module.js';
import { ReadersModule } from './readers/readers.module.js';
import { ReportsModule } from './reports/reports.module.js';
import { SeedModule } from './seed/seed.module.js';
import { StoreModule } from './store/store.module.js';

@Module({
  imports: [StoreModule, BooksModule, ReadersModule, LoansModule, ReportsModule, SeedModule],
  controllers: [HealthController],
})
export class AppModule {}
