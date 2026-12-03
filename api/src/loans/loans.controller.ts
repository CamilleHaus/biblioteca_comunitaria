import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { LoanView } from './loan-views.js';
import { CreateLoanDto, LoansQueryDto } from './loans.dto.js';
import { LoansService } from './loans.service.js';

@Controller('loans')
export class LoansController {
  constructor(private readonly loans: LoansService) {}

  @Get()
  list(@Query() query: LoansQueryDto): LoanView[] {
    return this.loans.list(query);
  }

  @Get(':id')
  get(@Param('id') id: string): LoanView {
    return this.loans.get(id);
  }

  @Post()
  create(@Body() body: CreateLoanDto): LoanView {
    return this.loans.create(body);
  }

  @Patch(':id/return')
  returnLoan(@Param('id') id: string): LoanView {
    return this.loans.returnLoan(id);
  }

  @Patch(':id/renew')
  renew(@Param('id') id: string): LoanView {
    return this.loans.renew(id);
  }
}

/** GET /readers/:id/loans lives here so the readers module does not depend on loans. */
@Controller('readers')
export class ReaderLoansController {
  constructor(private readonly loans: LoansService) {}

  @Get(':id/loans')
  history(@Param('id') id: string): LoanView[] {
    return this.loans.historyOfReader(id);
  }
}
