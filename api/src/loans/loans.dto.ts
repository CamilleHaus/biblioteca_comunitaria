import { IsIn, IsOptional, IsString } from 'class-validator';
import { LOAN_STATUSES, LoanStatus } from '../store/models.js';

/** Body of POST /loans. Existence of the copy and the reader is checked by LoansService. */
export class CreateLoanDto {
  @IsOptional()
  @IsString({ message: 'O exemplar (copyId) deve ser um texto.' })
  copyId?: string;

  @IsOptional()
  @IsString({ message: 'O leitor (readerId) deve ser um texto.' })
  readerId?: string;
}

export class LoansQueryDto {
  @IsOptional()
  @IsString({ message: 'O filtro readerId deve ser um texto.' })
  readerId?: string;

  @IsOptional()
  @IsString({ message: 'O filtro bookId deve ser um texto.' })
  bookId?: string;

  @IsOptional()
  @IsIn(LOAN_STATUSES, { message: 'O filtro status deve ser open (em dia), overdue (atrasado) ou returned (devolvido).' })
  status?: LoanStatus;
}
