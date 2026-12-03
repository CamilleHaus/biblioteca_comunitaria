import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { TestApp, createTestApp } from './app.factory.js';

describe('Readers (e2e)', () => {
  let t: TestApp;

  beforeAll(async () => {
    t = await createTestApp({ empty: true });
  });

  afterAll(async () => {
    await t.app.close();
  });

  const reader = { name: 'Leitor Teste 01', phone: '(00) 00000-0001', birthDate: '1990-05-10' };

  it('201: POST /readers creates a reader', async () => {
    const response = await request(t.server()).post('/readers').send(reader).expect(201);
    expect(response.body).toMatchObject({ id: 'reader-1', ...reader, openLoans: 0 });
  });

  it('400: POST /readers lists every violation', async () => {
    const response = await request(t.server())
      .post('/readers')
      .send({ name: '', phone: '0000', birthDate: '2027-02-30' })
      .expect(400);
    expect(response.body.message).toEqual([
      'O nome é obrigatório.',
      'O telefone deve estar no formato (00) 00000-0000.',
      'A data de nascimento deve ser uma data real no formato AAAA-MM-DD.',
    ]);
  });

  it('400: POST /readers rejects wrong types', async () => {
    const response = await request(t.server()).post('/readers').send({ ...reader, birthDate: 19900510 }).expect(400);
    expect(response.body.message).toEqual(['A data de nascimento deve ser um texto no formato AAAA-MM-DD.']);
  });

  it('409: POST /readers rejects a duplicated name and birth date', async () => {
    const response = await request(t.server())
      .post('/readers')
      .send({ ...reader, name: 'LEITOR teste 01', phone: '(00) 00000-0002' })
      .expect(409);
    expect(response.body.message).toBe(
      'Já existe um leitor com o nome "Leitor Teste 01" e nascimento em 10/05/1990 (reader-1).',
    );
  });

  it('200: GET /readers lists and searches', async () => {
    await request(t.server())
      .post('/readers')
      .send({ name: 'Leitora Teste Íris', phone: '(00) 00000-0002', birthDate: '2001-02-03' })
      .expect(201);
    const all = await request(t.server()).get('/readers').expect(200);
    expect(all.body).toHaveLength(2);
    const found = await request(t.server()).get('/readers').query({ q: 'iris' }).expect(200);
    expect(found.body.map((item: { id: string }) => item.id)).toEqual(['reader-2']);
  });

  it('200: GET /readers/:id returns the reader', async () => {
    const response = await request(t.server()).get('/readers/reader-2').expect(200);
    expect(response.body.name).toBe('Leitora Teste Íris');
  });

  it('404: GET /readers/:id for an unknown reader', async () => {
    const response = await request(t.server()).get('/readers/reader-404').expect(404);
    expect(response.body.message).toBe('Leitor "reader-404" não encontrado.');
  });

  it('200: PATCH /readers/:id updates only the sent fields', async () => {
    const response = await request(t.server()).patch('/readers/reader-2').send({ phone: '(00) 00000-0022' }).expect(200);
    expect(response.body).toMatchObject({ name: 'Leitora Teste Íris', phone: '(00) 00000-0022' });
  });

  it('400: PATCH /readers/:id with a future birth date', async () => {
    const response = await request(t.server()).patch('/readers/reader-2').send({ birthDate: '2027-01-04' }).expect(400);
    expect(response.body.message).toEqual(['A data de nascimento deve ser anterior a hoje.']);
  });

  it('404: PATCH /readers/:id for an unknown reader', async () => {
    await request(t.server()).patch('/readers/reader-404').send({ name: 'X' }).expect(404);
  });

  it('409: PATCH /readers/:id that would duplicate another reader', async () => {
    await request(t.server()).patch('/readers/reader-2').send({ name: 'Leitor Teste 01', birthDate: '1990-05-10' }).expect(409);
  });
});
