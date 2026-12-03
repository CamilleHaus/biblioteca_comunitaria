import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { SearchQueryDto } from '../common/search-query.dto.js';
import { BookDetail, BookSummary, CopyView } from './book-views.js';
import { BookInputDto, CopiesQueryDto, CopyConditionDto, CopyInputDto } from './books.dto.js';
import { BooksService } from './books.service.js';

@Controller('books')
export class BooksController {
  constructor(private readonly books: BooksService) {}

  @Get()
  list(@Query() query: SearchQueryDto): BookSummary[] {
    return this.books.list(query.q);
  }

  @Get(':id')
  get(@Param('id') id: string): BookDetail {
    return this.books.get(id);
  }

  @Post()
  create(@Body() body: BookInputDto): BookDetail {
    return this.books.create(body);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: BookInputDto): BookDetail {
    return this.books.update(id, body);
  }

  @Post(':id/copies')
  addCopy(@Param('id') id: string, @Body() body: CopyInputDto): CopyView {
    return this.books.addCopy(id, body);
  }
}

@Controller('copies')
export class CopiesController {
  constructor(private readonly books: BooksService) {}

  @Get()
  list(@Query() query: CopiesQueryDto): CopyView[] {
    return this.books.listCopies(query);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: CopyConditionDto): CopyView {
    return this.books.updateCopy(id, body);
  }
}
