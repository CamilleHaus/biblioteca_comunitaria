import { IsOptional, IsString } from 'class-validator';

/** Query of GET /reports/loans. Day format and period limits are checked by ReportsService. */
export class LoanReportQueryDto {
  @IsOptional()
  @IsString({ message: 'A data inicial (from) deve ser um texto no formato AAAA-MM-DD.' })
  from?: string;

  @IsOptional()
  @IsString({ message: 'A data final (to) deve ser um texto no formato AAAA-MM-DD.' })
  to?: string;
}
