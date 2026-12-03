import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Clock } from '../common/clock.js';
import { formatDayBr } from '../common/library-time.js';
import { compareText, matchesQuery, normalizeForSearch } from '../common/text.js';
import { RuleErrors } from '../common/validation.js';
import { LibraryStore } from '../store/library-store.js';
import { Reader } from '../store/models.js';
import { checkBirthDate, checkName, checkPhone } from './reader-rules.js';
import { ReaderSummary, toReaderSummary } from './reader-views.js';
import { ReaderInputDto } from './readers.dto.js';

@Injectable()
export class ReadersService {
  constructor(
    private readonly store: LibraryStore,
    private readonly clock: Clock,
  ) {}

  list(query?: string): ReaderSummary[] {
    const today = this.clock.today();
    return [...this.store.readers.values()]
      .filter((reader) => matchesQuery(query, reader.name, reader.phone))
      .sort((a, b) => compareText(a.name, b.name) || compareText(a.id, b.id))
      .map((reader) => toReaderSummary(this.store, reader, today));
  }

  get(id: string): ReaderSummary {
    return toReaderSummary(this.store, this.findReader(id), this.clock.today());
  }

  create(input: ReaderInputDto): ReaderSummary {
    const errors = new RuleErrors();
    const name = checkName(errors, input.name, true) ?? '';
    const phone = checkPhone(errors, input.phone, true) ?? '';
    const birthDate = checkBirthDate(errors, input.birthDate, this.clock.today(), true) ?? '';
    errors.throwIfAny();
    this.assertNotDuplicated(name, birthDate);

    const reader: Reader = {
      id: this.store.nextId('reader'),
      name,
      phone,
      birthDate,
      createdAt: this.clock.nowIso(),
    };
    this.store.readers.set(reader.id, reader);
    return this.get(reader.id);
  }

  update(id: string, input: ReaderInputDto): ReaderSummary {
    const reader = this.findReader(id);
    const errors = new RuleErrors();
    const name = checkName(errors, input.name, false);
    const phone = checkPhone(errors, input.phone, false);
    const birthDate = checkBirthDate(errors, input.birthDate, this.clock.today(), false);
    errors.throwIfAny();

    const updated: Reader = {
      ...reader,
      name: name ?? reader.name,
      phone: phone ?? reader.phone,
      birthDate: birthDate ?? reader.birthDate,
    };
    this.assertNotDuplicated(updated.name, updated.birthDate, reader.id);
    this.store.readers.set(reader.id, updated);
    return this.get(reader.id);
  }

  findReader(id: string): Reader {
    const reader = this.store.readers.get(id);
    if (!reader) throw new NotFoundException(`Leitor "${id}" não encontrado.`);
    return reader;
  }

  /** Two readers may share a name, but not a name and a birth date (accents and case ignored). */
  private assertNotDuplicated(name: string, birthDate: string, ignoreReaderId?: string): void {
    const key = normalizeForSearch(name);
    const twin = [...this.store.readers.values()].find(
      (reader) =>
        reader.id !== ignoreReaderId && reader.birthDate === birthDate && normalizeForSearch(reader.name) === key,
    );
    if (twin) {
      throw new ConflictException(
        `Já existe um leitor com o nome "${twin.name}" e nascimento em ${formatDayBr(birthDate)} (${twin.id}).`,
      );
    }
  }
}
