import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { SearchQueryDto } from '../common/search-query.dto.js';
import { ReaderSummary } from './reader-views.js';
import { ReaderInputDto } from './readers.dto.js';
import { ReadersService } from './readers.service.js';

@Controller('readers')
export class ReadersController {
  constructor(private readonly readers: ReadersService) {}

  @Get()
  list(@Query() query: SearchQueryDto): ReaderSummary[] {
    return this.readers.list(query.q);
  }

  @Get(':id')
  get(@Param('id') id: string): ReaderSummary {
    return this.readers.get(id);
  }

  @Post()
  create(@Body() body: ReaderInputDto): ReaderSummary {
    return this.readers.create(body);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: ReaderInputDto): ReaderSummary {
    return this.readers.update(id, body);
  }
}
