import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Clock } from '../common/clock.js';
import { yearOf } from '../common/library-time.js';
import { compareText, matchesQuery } from '../common/text.js';
import { RuleErrors } from '../common/validation.js';
import { LibraryStore } from '../store/library-store.js';
import { Book, Copy } from '../store/models.js';
import {
  MAX_AUTHOR_LENGTH,
  MAX_TITLE_LENGTH,
  checkCondition,
  checkCopyCode,
  checkIsbn,
  checkRequiredText,
  checkYear,
  copyCodeFor,
  isCopyCondition,
  normalizeIsbn,
} from './book-rules.js';
import { BookDetail, BookSummary, CopyView, toBookDetail, toBookSummary, toCopyView } from './book-views.js';
import { BookInputDto, CopyConditionDto, CopyInputDto } from './books.dto.js';

const TITLE_MESSAGES = {
  required: 'O título é obrigatório.',
  tooLong: `O título deve ter no máximo ${MAX_TITLE_LENGTH} caracteres.`,
};
const AUTHOR_MESSAGES = {
  required: 'O autor é obrigatório.',
  tooLong: `O autor deve ter no máximo ${MAX_AUTHOR_LENGTH} caracteres.`,
};

@Injectable()
export class BooksService {
  constructor(
    private readonly store: LibraryStore,
    private readonly clock: Clock,
  ) {}

  list(query?: string): BookSummary[] {
    return [...this.store.books.values()]
      .filter((book) => matchesQuery(query, book.title, book.author))
      .sort((a, b) => compareText(a.title, b.title) || compareText(a.id, b.id))
      .map((book) => toBookSummary(this.store, book));
  }

  get(id: string): BookDetail {
    return toBookDetail(this.store, this.findBook(id), this.clock.today());
  }

  create(input: BookInputDto): BookDetail {
    const errors = new RuleErrors();
    const title = checkRequiredText(errors, input.title ?? '', TITLE_MESSAGES, MAX_TITLE_LENGTH) ?? '';
    const author = checkRequiredText(errors, input.author ?? '', AUTHOR_MESSAGES, MAX_AUTHOR_LENGTH) ?? '';
    checkYear(errors, input.year, this.currentYear());
    const isbn = checkIsbn(errors, input.isbn) ?? null;
    errors.throwIfAny();
    this.assertIsbnAvailable(isbn);

    const book: Book = {
      id: this.store.nextId('book'),
      title,
      author,
      year: input.year ?? null,
      isbn,
      createdAt: this.clock.nowIso(),
    };
    this.store.books.set(book.id, book);
    return this.get(book.id);
  }

  update(id: string, input: BookInputDto): BookDetail {
    const book = this.findBook(id);
    const errors = new RuleErrors();
    const title = checkRequiredText(errors, input.title, TITLE_MESSAGES, MAX_TITLE_LENGTH);
    const author = checkRequiredText(errors, input.author, AUTHOR_MESSAGES, MAX_AUTHOR_LENGTH);
    checkYear(errors, input.year, this.currentYear());
    const isbn = checkIsbn(errors, input.isbn);
    errors.throwIfAny();
    if (isbn) this.assertIsbnAvailable(isbn, book.id);

    const updated: Book = {
      ...book,
      title: title ?? book.title,
      author: author ?? book.author,
      year: input.year === undefined ? book.year : input.year,
      isbn: isbn === undefined ? book.isbn : isbn,
    };
    this.store.books.set(book.id, updated);
    return this.get(book.id);
  }

  listCopies(filters: { q?: string; available?: boolean }): CopyView[] {
    const today = this.clock.today();
    return [...this.store.copies.values()]
      .map((copy) => toCopyView(this.store, copy, today))
      .filter((view) => filters.available === undefined || view.available === filters.available)
      .filter((view) => matchesQuery(filters.q, view.code, view.bookTitle, view.bookAuthor))
      .sort((a, b) => compareText(a.bookTitle, b.bookTitle) || compareText(a.code, b.code));
  }

  addCopy(bookId: string, input: CopyInputDto): CopyView {
    const book = this.findBook(bookId);
    const errors = new RuleErrors();
    const code = input.code === undefined ? this.nextFreeCopyCode() : checkCopyCode(errors, input.code);
    checkCondition(errors, input.condition, false);
    errors.throwIfAny();
    this.assertCopyCodeAvailable(code);

    const copy: Copy = {
      id: this.store.nextId('copy'),
      bookId: book.id,
      code,
      condition: isCopyCondition(input.condition) ? input.condition : 'good',
      createdAt: this.clock.nowIso(),
    };
    this.store.copies.set(copy.id, copy);
    return toCopyView(this.store, copy, this.clock.today());
  }

  updateCopy(copyId: string, input: CopyConditionDto): CopyView {
    const copy = this.findCopy(copyId);
    const errors = new RuleErrors();
    checkCondition(errors, input.condition, true);
    errors.throwIfAny();
    const updated: Copy = { ...copy, condition: isCopyCondition(input.condition) ? input.condition : copy.condition };
    this.store.copies.set(copy.id, updated);
    return toCopyView(this.store, updated, this.clock.today());
  }

  findBook(id: string): Book {
    const book = this.store.books.get(id);
    if (!book) throw new NotFoundException(`Livro "${id}" não encontrado.`);
    return book;
  }

  findCopy(id: string): Copy {
    const copy = this.store.copies.get(id);
    if (!copy) throw new NotFoundException(`Exemplar "${id}" não encontrado.`);
    return copy;
  }

  private currentYear(): number {
    return yearOf(this.clock.today());
  }

  private assertIsbnAvailable(isbn: string | null, ignoreBookId?: string): void {
    if (!isbn) return;
    const digits = normalizeIsbn(isbn);
    const owner = [...this.store.books.values()].find(
      (book) => book.id !== ignoreBookId && book.isbn !== null && normalizeIsbn(book.isbn) === digits,
    );
    if (owner) {
      throw new ConflictException(`Já existe um livro com o ISBN ${isbn}: "${owner.title}" (${owner.id}).`);
    }
  }

  private assertCopyCodeAvailable(code: string): void {
    const owner = [...this.store.copies.values()].find((copy) => copy.code === code);
    if (owner) {
      const book = this.store.books.get(owner.bookId);
      throw new ConflictException(`Já existe um exemplar com a etiqueta ${code} (livro "${book?.title ?? owner.bookId}").`);
    }
  }

  private nextFreeCopyCode(): string {
    const used = new Set([...this.store.copies.values()].map((copy) => copy.code));
    let sequence = this.store.copies.size + 1;
    while (used.has(copyCodeFor(sequence))) sequence += 1;
    return copyCodeFor(sequence);
  }
}
