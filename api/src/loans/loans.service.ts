import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Clock } from '../common/clock.js';
import { addDays, formatDayBr, toLibraryDay } from '../common/library-time.js';
import { RuleErrors } from '../common/validation.js';
import { LibraryStore } from '../store/library-store.js';
import { loanStatus } from '../store/loan-status.js';
import { Loan } from '../store/models.js';
import { LoanView, compareLoansNewestFirst, toLoanView } from './loan-views.js';
import { CreateLoanDto, LoansQueryDto } from './loans.dto.js';

export const LOAN_PERIOD_DAYS = 14;
export const MAX_OPEN_LOANS = 3;
export const MAX_RENEWALS = 2;

@Injectable()
export class LoansService {
  constructor(
    private readonly store: LibraryStore,
    private readonly clock: Clock,
  ) {}

  list(filters: LoansQueryDto = {}): LoanView[] {
    const today = this.clock.today();
    return [...this.store.loans.values()]
      .filter((loan) => !filters.readerId || loan.readerId === filters.readerId)
      .filter((loan) => !filters.bookId || this.store.bookOfCopy(loan.copyId)?.id === filters.bookId)
      .filter((loan) => !filters.status || loanStatus(loan, today) === filters.status)
      .sort(compareLoansNewestFirst)
      .map((loan) => toLoanView(this.store, loan, today));
  }

  get(id: string): LoanView {
    return toLoanView(this.store, this.findLoan(id), this.clock.today());
  }

  historyOfReader(readerId: string): LoanView[] {
    if (!this.store.readers.has(readerId)) throw new NotFoundException(`Leitor "${readerId}" não encontrado.`);
    return this.list({ readerId });
  }

  create(input: CreateLoanDto): LoanView {
    const errors = new RuleErrors();
    const copyId = input.copyId?.trim() ?? '';
    const readerId = input.readerId?.trim() ?? '';
    if (!copyId) errors.add('Informe o exemplar (copyId).');
    else errors.addIf(!this.store.copies.has(copyId), `O exemplar "${copyId}" não existe.`);
    if (!readerId) errors.add('Informe o leitor (readerId).');
    else errors.addIf(!this.store.readers.has(readerId), `O leitor "${readerId}" não existe.`);
    errors.throwIfAny();

    this.assertCopyAvailable(copyId);
    this.assertReaderCanBorrow(readerId);

    const now = this.clock.nowIso();
    const loan: Loan = {
      id: this.store.nextId('loan'),
      copyId,
      readerId,
      loanedAt: now,
      dueDate: addDays(this.clock.today(), LOAN_PERIOD_DAYS),
      returnedAt: null,
      renewals: 0,
      renewedAt: [],
      createdAt: now,
    };
    this.store.loans.set(loan.id, loan);
    return this.get(loan.id);
  }

  returnLoan(id: string): LoanView {
    const loan = this.findLoan(id);
    if (loan.returnedAt) {
      throw new ConflictException(
        `Este empréstimo já foi devolvido em ${formatDayBr(toLibraryDay(loan.returnedAt))}.`,
      );
    }
    this.store.loans.set(loan.id, { ...loan, returnedAt: this.clock.nowIso() });
    return this.get(loan.id);
  }

  renew(id: string): LoanView {
    const loan = this.findLoan(id);
    const status = loanStatus(loan, this.clock.today());
    if (status === 'returned') {
      throw new ConflictException('Não é possível renovar um empréstimo que já foi devolvido.');
    }
    if (status === 'overdue') {
      throw new ConflictException(
        `Não é possível renovar um empréstimo atrasado (prazo era ${formatDayBr(loan.dueDate)}). Registre a devolução.`,
      );
    }
    if (loan.renewals >= MAX_RENEWALS) {
      throw new ConflictException(`Este empréstimo já foi renovado ${MAX_RENEWALS} vezes, o máximo permitido.`);
    }
    this.store.loans.set(loan.id, {
      ...loan,
      dueDate: addDays(loan.dueDate, LOAN_PERIOD_DAYS),
      renewals: loan.renewals + 1,
      renewedAt: [...loan.renewedAt, this.clock.nowIso()],
    });
    return this.get(loan.id);
  }

  findLoan(id: string): Loan {
    const loan = this.store.loans.get(id);
    if (!loan) throw new NotFoundException(`Empréstimo "${id}" não encontrado.`);
    return loan;
  }

  private assertCopyAvailable(copyId: string): void {
    const current = this.store.openLoanOfCopy(copyId);
    if (!current) return;
    const copy = this.store.copies.get(copyId);
    throw new ConflictException(
      `O exemplar ${copy?.code ?? copyId} já está emprestado (empréstimo ${current.id}, prazo ${formatDayBr(current.dueDate)}).`,
    );
  }

  private assertReaderCanBorrow(readerId: string): void {
    const today = this.clock.today();
    const open = this.store.loansOfReader(readerId).filter((loan) => loan.returnedAt === null);
    const overdue = open.filter((loan) => loanStatus(loan, today) === 'overdue');
    if (overdue.length > 0) {
      throw new ConflictException(
        `O leitor tem ${overdue.length === 1 ? '1 empréstimo atrasado' : `${overdue.length} empréstimos atrasados`} e só pode pegar outro livro depois de devolver.`,
      );
    }
    if (open.length >= MAX_OPEN_LOANS) {
      throw new ConflictException(`O leitor já tem ${MAX_OPEN_LOANS} empréstimos em aberto, o máximo permitido.`);
    }
  }
}
