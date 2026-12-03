import { beforeEach, describe, expect, it } from 'vitest';
import { TestContext, captureHttpError, createTestContext, errorMessages } from '../testing/context.js';

describe('ReadersService', () => {
  let ctx: TestContext;

  beforeEach(() => {
    ctx = createTestContext();
  });

  function createReader(name = 'Leitor Teste 01', phone = '(00) 00000-0001', birthDate = '1990-05-10') {
    return ctx.readers.create({ name, phone, birthDate });
  }

  describe('create', () => {
    it('creates a reader with sequential id and loan counters', () => {
      expect(createReader('  Leitor   Teste 01 ')).toEqual({
        id: 'reader-1',
        name: 'Leitor Teste 01',
        phone: '(00) 00000-0001',
        birthDate: '1990-05-10',
        createdAt: '2027-01-04T15:00:00.000Z',
        openLoans: 0,
        overdueLoans: 0,
        totalLoans: 0,
      });
      expect(createReader('Leitor Teste 02').id).toBe('reader-2');
    });

    it('requires name, phone and birth date, reporting all at once', () => {
      expect(errorMessages(() => ctx.readers.create({}))).toEqual([
        'O nome é obrigatório.',
        'O telefone é obrigatório.',
        'A data de nascimento é obrigatória.',
      ]);
    });

    it('limits the name length', () => {
      expect(errorMessages(() => createReader('L'.repeat(121)))).toEqual(['O nome deve ter no máximo 120 caracteres.']);
      expect(createReader('L'.repeat(120)).name).toHaveLength(120);
    });

    it.each(['(00) 00000-0001', ' (21) 98765-4321 '])('accepts the phone %s', (phone) => {
      expect(createReader('Leitor', phone).phone).toBe(phone.trim());
    });

    it.each(['00000000001', '(00) 0000-0001', '(00)00000-0001', '00 00000-0001', '(00) 00000-00011', '(0a) 00000-0001'])(
      'rejects the phone %s',
      (phone) => {
        expect(errorMessages(() => createReader('Leitor', phone))).toEqual([
          'O telefone deve estar no formato (00) 00000-0000.',
        ]);
      },
    );

    it.each(['2027-02-29', '1990-13-01', '10/05/1990', '1990-5-10', 'ontem'])('rejects the birth date %s', (birthDate) => {
      expect(errorMessages(() => createReader('Leitor', '(00) 00000-0001', birthDate))).toEqual([
        'A data de nascimento deve ser uma data real no formato AAAA-MM-DD.',
      ]);
    });

    it('requires the birth date to be before today in Brasília', () => {
      expect(createReader('Leitor A', '(00) 00000-0001', '2027-01-03').birthDate).toBe('2027-01-03');
      for (const birthDate of ['2027-01-04', '2027-01-05', '2030-01-01']) {
        expect(errorMessages(() => createReader('Leitor B', '(00) 00000-0001', birthDate))).toEqual([
          'A data de nascimento deve ser anterior a hoje.',
        ]);
      }
    });

    it('uses the Brasília day: at 23:00 on Jan 4th (02:00 UTC on the 5th) Jan 4th is still today', () => {
      ctx = createTestContext('2027-01-05T02:00:00.000Z');
      expect(errorMessages(() => createReader('Leitor', '(00) 00000-0001', '2027-01-04'))).toEqual([
        'A data de nascimento deve ser anterior a hoje.',
      ]);
    });

    it('rejects the same name and birth date (409), ignoring case and accents', () => {
      createReader('Leitora Teste Ágata', '(00) 00000-0001', '1985-01-20');
      const error = captureHttpError(() => createReader('leitora teste agata', '(00) 00000-0002', '1985-01-20'));
      expect(error.status).toBe(409);
      expect(error.body).toMatchObject({
        message: 'Já existe um leitor com o nome "Leitora Teste Ágata" e nascimento em 20/01/1985 (reader-1).',
      });
    });

    it('allows the same name with another birth date', () => {
      createReader('Leitor Teste 01', '(00) 00000-0001', '1985-01-20');
      expect(createReader('Leitor Teste 01', '(00) 00000-0001', '1985-01-21').id).toBe('reader-2');
    });
  });

  describe('list and get', () => {
    beforeEach(() => {
      createReader('Leitora Teste Élida', '(00) 00000-0003');
      createReader('Leitor Teste Bruno', '(00) 00000-0002');
      createReader('Leitor Teste Ana', '(00) 00000-0001');
    });

    it('lists readers sorted by name', () => {
      expect(ctx.readers.list().map((reader) => reader.name)).toEqual([
        'Leitor Teste Ana',
        'Leitor Teste Bruno',
        'Leitora Teste Élida',
      ]);
    });

    it('searches name ignoring accents, or phone', () => {
      expect(ctx.readers.list('ELIDA').map((reader) => reader.id)).toEqual(['reader-1']);
      expect(ctx.readers.list('00000-0002').map((reader) => reader.id)).toEqual(['reader-2']);
      expect(ctx.readers.list('ninguém')).toEqual([]);
    });

    it('counts open and overdue loans', () => {
      const base = { copyId: 'copy-1', readerId: 'reader-1', renewals: 0, renewedAt: [], createdAt: '' };
      ctx.store.loans.set('loan-1', { ...base, id: 'loan-1', loanedAt: '', dueDate: '2027-01-10', returnedAt: null });
      ctx.store.loans.set('loan-2', { ...base, id: 'loan-2', loanedAt: '', dueDate: '2027-01-01', returnedAt: null });
      ctx.store.loans.set('loan-3', { ...base, id: 'loan-3', loanedAt: '', dueDate: '2026-12-01', returnedAt: 'x' });
      expect(ctx.readers.get('reader-1')).toMatchObject({ openLoans: 2, overdueLoans: 1, totalLoans: 3 });
    });

    it('returns 404 for an unknown reader', () => {
      const error = captureHttpError(() => ctx.readers.get('reader-99'));
      expect(error).toMatchObject({ status: 404, body: { message: 'Leitor "reader-99" não encontrado.' } });
    });
  });

  describe('update', () => {
    beforeEach(() => {
      createReader('Leitor Teste 01', '(00) 00000-0001', '1990-05-10');
      createReader('Leitor Teste 02', '(00) 00000-0002', '1991-06-11');
    });

    it('changes only the fields sent', () => {
      expect(ctx.readers.update('reader-1', { phone: '(00) 00000-0009' })).toMatchObject({
        name: 'Leitor Teste 01',
        phone: '(00) 00000-0009',
        birthDate: '1990-05-10',
      });
    });

    it('validates the fields sent', () => {
      expect(errorMessages(() => ctx.readers.update('reader-1', { name: ' ', phone: '123', birthDate: '2099-01-01' }))).toEqual([
        'O nome é obrigatório.',
        'O telefone deve estar no formato (00) 00000-0000.',
        'A data de nascimento deve ser anterior a hoje.',
      ]);
    });

    it('rejects becoming a duplicate of another reader (409)', () => {
      expect(captureHttpError(() => ctx.readers.update('reader-1', { name: 'Leitor Teste 02', birthDate: '1991-06-11' })).status).toBe(409);
      expect(captureHttpError(() => ctx.readers.update('reader-2', { name: 'LEITOR TESTE 01', birthDate: '1990-05-10' })).status).toBe(409);
    });

    it('allows saving a reader with its own name and birth date', () => {
      expect(ctx.readers.update('reader-1', { name: 'Leitor Teste 01', birthDate: '1990-05-10' }).id).toBe('reader-1');
    });

    it('returns 404 for an unknown reader', () => {
      expect(captureHttpError(() => ctx.readers.update('reader-9', { name: 'X' })).status).toBe(404);
    });
  });
});
