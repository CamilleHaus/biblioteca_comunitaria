import { Module } from '@nestjs/common';
import { BooksController, CopiesController } from './books.controller.js';
import { BooksService } from './books.service.js';

@Module({
  controllers: [BooksController, CopiesController],
  providers: [BooksService],
  exports: [BooksService],
})
export class BooksModule {}
