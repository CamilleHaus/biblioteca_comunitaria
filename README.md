# Biblioteca Comunitária

Sistema usado pela equipe de uma biblioteca de bairro para cadastrar livros e leitores e controlar empréstimos e devoluções.

- `api/`: API REST em NestJS (TypeScript), dados em memória, porta **3001**.
- `web/`: interface em Next.js (App Router), porta **3000**.

## Como rodar

```bash
# terminal 1
cd api && npm ci && npm run start:dev

# terminal 2
cd web && npm ci && npm run dev
```

## Testes e lint

```bash
cd api && npm test && npm run test:e2e && npm run lint
cd web && npm test && npm run lint
```

## Licença

MIT. Veja [LICENSE](LICENSE).
