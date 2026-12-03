import { Module } from '@nestjs/common';
import { LoansController, ReaderLoansController } from './loans.controller.js';
import { LoansService } from './loans.service.js';

@Module({
  controllers: [LoansController, ReaderLoansController],
  providers: [LoansService],
  exports: [LoansService],
})
export class LoansModule {}
