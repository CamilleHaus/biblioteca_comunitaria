import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { TestApp, createTestApp } from './app.factory.js';

/** Uses the seed generated from the fixed anchor 2027-01-04 (SEED_ANCHOR_DATE in vitest.config.ts). */
describe('Reports and seeded data (e2e)', () => {
  let t: TestApp;

  beforeAll(async () => {
    t = await createTestApp();
  });

  afterAll(async () => {
    await t.app.close();
  });

  it('starts with the seeded books, copies and readers', async () => {
    const books = await request(t.server()).get('/books').expect(200);
    const copies = await request(t.server()).get('/copies').expect(200);
    const readers = await request(t.server()).get('/readers').expect(200);
    expect([books.body.length, copies.body.length, readers.body.length]).toEqual([30, 40, 25]);
  });

  it('has at least 3 overdue loans on the anchor', async () => {
    const response = await request(t.server()).get('/loans').query({ status: 'overdue' }).expect(200);
    expect(response.body.length).toBeGreaterThanOrEqual(3);
  });

  it('200: GET /reports/loans for the four weeks before the anchor', async () => {
    const response = await request(t.server())
      .get('/reports/loans')
      .query({ from: '2026-12-07', to: '2027-01-03' })
      .expect(200);
    expect(response.body).toMatchObject({
      period: { from: '2026-12-07', to: '2027-01-03', days: 28 },
      today: '2027-01-04',
      loansCount: 16,
      returnsCount: 9,
      renewalsCount: 3,
      returnsOnTime: 6,
      returnsLate: 3,
      lateRate: 33.3,
    });
    expect(response.body.topBooks).toHaveLength(5);
    expect(response.body.overdueToday.map((row: { loanId: string }) => row.loanId)).toHaveLength(4);
    expect(response.body.overdueToday[0]).toMatchObject({ readerName: 'Leitor Teste 14', daysOverdue: 6 });
  });

  it('400: invalid period', async () => {
    const reversed = await request(t.server())
      .get('/reports/loans')
      .query({ from: '2027-01-10', to: '2027-01-01' })
      .expect(400);
    expect(reversed.body.message).toEqual(['A data inicial deve ser anterior ou igual à data final.']);
    const tooLong = await request(t.server())
      .get('/reports/loans')
      .query({ from: '2026-01-01', to: '2026-12-31' })
      .expect(400);
    expect(tooLong.body.message).toEqual(['O período pode ter no máximo 92 dias.']);
    const missing = await request(t.server()).get('/reports/loans').expect(400);
    expect(missing.body.message).toHaveLength(2);
  });

  it('404: unknown report', async () => {
    await request(t.server()).get('/reports/readers').expect(404);
  });
});
