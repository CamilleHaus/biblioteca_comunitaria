import { Controller, Get, Query } from '@nestjs/common';
import { LoanReport } from './report.types.js';
import { LoanReportQueryDto } from './reports.dto.js';
import { ReportsService } from './reports.service.js';

@Controller('reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get('loans')
  loans(@Query() query: LoanReportQueryDto): LoanReport {
    return this.reports.loanReport(query);
  }
}
