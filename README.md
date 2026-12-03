# Biblioteca Comunitária

Sistema usado pela equipe de uma biblioteca de bairro para **cadastrar livros, exemplares e leitores** e **controlar empréstimos e devoluções**, com um painel do dia e um relatório por período.

| Pasta  | O que é | Tecnologia | Porta |
| ------ | ------- | ---------- | ----- |
| `api/` | API REST, dados **em memória** (sem banco) | NestJS 12, `class-validator`, Vitest, oxlint | **3001** |
| `web/` | Interface usada pela equipe | Next.js 16 (App Router, Server Components), Vitest + Testing Library, ESLint | **3000** |

Tudo é escrito em TypeScript. As mensagens para quem usa o sistema estão em português; o código, em inglês.

## Como rodar

Requisitos: Node.js 22.22 ou mais recente (ou 24.15+) e npm. Em versões anteriores do Node 22 tudo funciona, mas o `npm ci` da API mostra avisos `EBADENGINE` do Nest CLI.

Use dois terminais:

```bash
# terminal 1: API em http://localhost:3001
cd api
npm ci
npm run start:dev
```

```bash
# terminal 2: web em http://localhost:3000
cd web
npm ci
npm run dev
```

Abra <http://localhost:3000>. A API já sobe com os dados de exemplo (veja [Seed](#seed-dados-de-exemplo)). Como os dados ficam em memória, **reiniciar a API volta tudo ao estado do seed**.

Para rodar em modo de produção: `cd api && npm run build && npm start` e `cd web && npm run build && npm start`.

## Variáveis de ambiente

Nenhuma é obrigatória; os padrões funcionam para rodar localmente.

| Onde | Variável | Padrão | Para que serve |
| ---- | -------- | ------ | -------------- |
| api | `PORT` | `3001` | Porta da API. |
| api | `CORS_ORIGIN` | `http://localhost:3000` | Origem liberada no CORS (o endereço do web). |
| api | `SEED_ANCHOR_DATE` | segunda-feira da semana atual (Brasília) | Data âncora do seed, no formato `AAAA-MM-DD`. Uma data inválida impede a API de subir, com mensagem clara. |
| web | `API_URL` | `http://localhost:3001` | URL da API usada pelos Server Components (no servidor do Next). |
| web | `NEXT_PUBLIC_API_URL` | `http://localhost:3001` | URL da API usada no navegador (formulários e botões). É embutida no build: mudou, rode `npm run build` de novo. |

Exemplo: `SEED_ANCHOR_DATE=2027-01-04 npm run start:dev` (no PowerShell: `$env:SEED_ANCHOR_DATE='2027-01-04'; npm run start:dev`).

## Testes e lint

```bash
cd api
npm test            # unitários (src/**/*.spec.ts)
npm run test:e2e    # e2e com a aplicação inteira (test/*.e2e-spec.ts)
npm run lint        # oxlint
npx tsc --noEmit    # checagem de tipos

cd ../web
npm test                          # Vitest + Testing Library (jsdom)
npx next typegen && npx tsc --noEmit
npm run lint                      # ESLint (config do Next)
```

Os testes nunca dependem do dia em que rodam: a API usa um relógio fixo (segunda-feira **04/01/2027, 12:00 em Brasília**) e a âncora fixa `2027-01-04`; o web testa as funções de data com a máquina em `UTC`, `America/Sao_Paulo`, `Asia/Tokyo` e `Pacific/Pago_Pago`.

> **Windows:** os scripts `npm test` passam por `scripts/vitest.mjs`, que inicia o Vitest com a letra da unidade em maiúscula. Num diretório como `c:\...` (comum no terminal do VS Code) o Vitest carrega o próprio runner duas vezes e todos os testes falham com `Cannot read properties of undefined (reading 'config')`. Rodar `npx vitest` diretamente nesse caso reproduz o problema; use os scripts do npm.

## Rotas da API

| Método | Rota | Descrição | Códigos |
| ------ | ---- | --------- | ------- |
| GET | `/books?q=` | Lista livros (busca por título ou autor, sem diferenciar maiúsculas e acentos), com total de exemplares e disponíveis | 200, 400 |
| GET | `/books/:id` | Livro com os exemplares, a situação de cada um e quantos estão disponíveis | 200, 404 |
| POST | `/books` | Cadastra livro | 201, 400, 409 |
| PATCH | `/books/:id` | Altera livro (parcial; `year` e `isbn` aceitam `null` para limpar) | 200, 400, 404, 409 |
| POST | `/books/:id/copies` | Adiciona exemplar (`code` opcional: sem ele, gera o próximo `BC-0000`; `condition` padrão `good`) | 201, 400, 404, 409 |
| PATCH | `/copies/:id` | Altera só o estado (`condition`) do exemplar | 200, 400, 404 |
| GET | `/copies?available=&q=` | Lista exemplares com dados do livro; usada na tela de novo empréstimo | 200, 400 |
| GET | `/readers?q=` | Lista leitores (busca por nome ou telefone), com empréstimos em aberto e atrasados | 200, 400 |
| GET | `/readers/:id` | Leitor | 200, 404 |
| POST | `/readers` | Cadastra leitor | 201, 400, 409 |
| PATCH | `/readers/:id` | Altera leitor (parcial) | 200, 400, 404, 409 |
| GET | `/readers/:id/loans` | Histórico de empréstimos do leitor (mais recentes primeiro) | 200, 404 |
| GET | `/loans?readerId=&bookId=&status=` | Lista empréstimos; `status` = `open` (em dia), `overdue` (atrasado) ou `returned` (devolvido) | 200, 400 |
| GET | `/loans/:id` | Empréstimo | 200, 404 |
| POST | `/loans` | Empresta (`copyId`, `readerId`) por 14 dias | 201, 400, 409 |
| PATCH | `/loans/:id/return` | Registra a devolução agora | 200, 404, 409 |
| PATCH | `/loans/:id/renew` | Renova: soma 14 dias ao prazo | 200, 404, 409 |
| GET | `/reports/loans?from=&to=` | Relatório do período | 200, 400 |
| GET | `/health` | Verificação simples de que a API está no ar | 200 |

Formato dos erros:

```json
{ "statusCode": 400, "error": "Bad Request", "message": ["O título é obrigatório.", "O autor é obrigatório."] }
{ "statusCode": 409, "error": "Conflict", "message": "O leitor já tem 3 empréstimos em aberto, o máximo permitido." }
```

Erros **400** trazem sempre uma lista com todas as mensagens; **404** e **409** trazem uma mensagem que explica o motivo.

## Regras

### Datas e fuso horário

- A biblioteca funciona no horário de **Brasília** (`America/Sao_Paulo`). Instantes (`createdAt`, `loanedAt`, `returnedAt`…) são guardados em UTC, em ISO 8601.
- Um "dia" (`dueDate`, `birthDate`, período do relatório) é sempre um dia do calendário de Brasília, no formato `AAAA-MM-DD`. Às 23h30 de 04/01 em Brasília já é dia 05 em UTC, mas para o sistema ainda é dia 04.
- Toda a lógica de datas da API fica em `api/src/common/library-time.ts`; no web, em `web/lib/library-time.ts`. O web mostra datas e horas em Brasília qualquer que seja o fuso da máquina.

### Parte 1: livros e exemplares

- `Book`: `id` (`book-1`, `book-2`…), `title`, `author`, `year` (opcional), `isbn` (opcional), `createdAt`.
- `Copy` (exemplar físico): `id` (`copy-1`…), `bookId`, `code` (etiqueta única, ex.: `BC-0001`), `condition` (`good` = bom, `worn` = desgastado), `createdAt`.
- Título e autor são obrigatórios; espaços nas pontas são removidos. Limites: título até 200 caracteres, autor até 120.
- Ano: inteiro de 1450 até o ano atual (em Brasília).
- ISBN: 10 ou 13 dígitos, aceitando hífens; não pode repetir entre livros (comparado sem hífens) → **409**.
- Etiqueta do exemplar: até 20 caracteres (letras, números, hífen), guardada em maiúsculas e única → **409**.
- O DTO só confere os tipos (texto, número); o serviço confere as regras e junta todos os erros numa única resposta **400**.
- Livro ou exemplar inexistente na URL → **404**.

### Parte 2: leitores

- `Reader`: `id` (`reader-1`…), `name`, `phone`, `birthDate`, `createdAt`.
- Nome obrigatório (até 120 caracteres); telefone obrigatório no formato `(00) 00000-0000`; data de nascimento real (`AAAA-MM-DD`) e anterior a hoje.
- Não pode haver dois leitores com o mesmo nome (sem diferenciar maiúsculas e acentos) **e** a mesma data de nascimento → **409**.

### Parte 3: empréstimos

- `Loan`: `id` (`loan-1`…), `copyId`, `readerId`, `loanedAt`, `dueDate`, `returnedAt` (ou `null`), `renewals`, `renewedAt` (instantes das renovações, usados no relatório), `createdAt`.
- A situação é calculada a cada leitura, nunca guardada: **em dia** (`open`), **atrasado** (`overdue`: hoje é depois do `dueDate` e não foi devolvido) ou **devolvido** (`returned`). No próprio dia do prazo o empréstimo ainda está em dia.
- Prazo: **14 dias** a partir de hoje (Brasília). Renovar soma 14 dias ao prazo atual.
- Recusas com **409** e mensagem explicando o motivo:
  - o exemplar já está emprestado;
  - o leitor tem empréstimo atrasado (precisa devolver antes);
  - o leitor já tem **3** empréstimos em aberto;
  - renovar mais de **2** vezes, renovar empréstimo atrasado ou já devolvido;
  - devolver o que já foi devolvido.
- Leitor ou exemplar inexistente **no corpo** do `POST /loans` → **400**; empréstimo inexistente **na URL** → **404**.

### Parte 4: relatório

`GET /reports/loans?from=AAAA-MM-DD&to=AAAA-MM-DD` (dias de Brasília, `from` ≤ `to`, no máximo **92 dias** contando as duas pontas; senão **400**):

- `loansCount`, `returnsCount`, `renewalsCount`: empréstimos feitos, devoluções e renovações dentro do período;
- `returnsOnTime` e `returnsLate`: devoluções do período feitas até o prazo ou depois dele;
- `lateRate`: percentual de devoluções com atraso, com uma casa decimal (ex.: `33.3`); `null` se não houve devoluções;
- `topBooks`: os 5 livros mais emprestados no período (empate: ordem alfabética);
- `overdueToday`: empréstimos atrasados **hoje** (independe do período), com leitor, telefone, livro, exemplar, prazo e dias de atraso, do mais atrasado para o menos.

## Seed (dados de exemplo)

Ao subir, a API gera os dados a partir de uma **data âncora** (`SEED_ANCHOR_DATE`; padrão: a segunda-feira da semana atual em Brasília). Todas as datas são relativas à âncora, então o sistema sempre tem empréstimos em dia, atrasados e devolvidos, seja qual for o dia em que roda. Nenhum evento do seed acontece no dia da âncora ou depois.

Todos os dados são fictícios:

- **30 livros**: "Livro Exemplo 01" a "Livro Exemplo 30", de "Autora Exemplo A" a "Autor Exemplo H". Um em cada três tem ISBN fictício começando por zeros (`000-0-000000-03-0`, `000-0-000000-06-0`…).
- **40 exemplares** (`BC-0001` a `BC-0040`): os livros 01 a 05 e 08 têm 2 exemplares; os livros 06 e 07 têm 3; os demais, 1. Estão desgastados (`worn`): BC-0002, BC-0009, BC-0014, BC-0021, BC-0027, BC-0033 e BC-0038.
- **25 leitores**: "Leitor Teste 01" a "Leitor Teste 25", telefones `(00) 00000-0001` a `(00) 00000-0025`.
- **26 empréstimos**: 13 devolvidos (9 no prazo, 4 com atraso), 4 atrasados e 9 em dia. O **Leitor Teste 01** está no limite de 3 empréstimos em aberto; o **loan-10** já foi renovado 2 vezes; os leitores 14 a 17 estão com atraso e não podem pegar outro livro.

Datas geradas com a âncora **`2027-01-04`** (segunda-feira), a mesma usada nos testes:

| Empréstimo | Leitor | Exemplar (livro) | Emprestado em | Renovações | Prazo | Devolvido em | Situação em 04/01/2027 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| loan-1 | Leitor Teste 02 | BC-0011 (Livro Exemplo 06) | 09/11/2026 | 0 | 23/11/2026 | 20/11/2026 | devolvido no prazo |
| loan-2 | Leitor Teste 03 | BC-0012 (Livro Exemplo 06) | 16/11/2026 | 0 | 30/11/2026 | 25/11/2026 | devolvido no prazo |
| loan-3 | Leitor Teste 10 | BC-0019 (Livro Exemplo 09) | 16/11/2026 | 0 | 30/11/2026 | 05/12/2026 | devolvido com atraso |
| loan-4 | Leitor Teste 13 | BC-0023 (Livro Exemplo 13) | 20/11/2026 | 1 (02/12/2026) | 18/12/2026 | 17/12/2026 | devolvido no prazo |
| loan-5 | Leitor Teste 04 | BC-0013 (Livro Exemplo 06) | 23/11/2026 | 0 | 07/12/2026 | 05/12/2026 | devolvido no prazo |
| loan-6 | Leitor Teste 11 | BC-0020 (Livro Exemplo 10) | 30/11/2026 | 0 | 14/12/2026 | 18/12/2026 | devolvido com atraso |
| loan-7 | Leitor Teste 05 | BC-0014 (Livro Exemplo 07) | 30/11/2026 | 0 | 14/12/2026 | 13/12/2026 | devolvido no prazo |
| loan-8 | Leitor Teste 17 | BC-0027 (Livro Exemplo 17) | 05/12/2026 | 1 (17/12/2026) | 02/01/2027 | — | **atrasado** (2 dias) |
| loan-9 | Leitor Teste 02 | BC-0022 (Livro Exemplo 12) | 05/12/2026 | 0 | 19/12/2026 | 23/12/2026 | devolvido com atraso |
| loan-10 | Leitor Teste 18 | BC-0028 (Livro Exemplo 18) | 05/12/2026 | 2 (17/12/2026 e 31/12/2026) | 16/01/2027 | — | em dia |
| loan-11 | Leitor Teste 06 | BC-0015 (Livro Exemplo 07) | 07/12/2026 | 0 | 21/12/2026 | 15/12/2026 | devolvido no prazo |
| loan-12 | Leitor Teste 12 | BC-0021 (Livro Exemplo 11) | 11/12/2026 | 0 | 25/12/2026 | 27/12/2026 | devolvido com atraso |
| loan-13 | Leitor Teste 07 | BC-0016 (Livro Exemplo 07) | 14/12/2026 | 0 | 28/12/2026 | 26/12/2026 | devolvido no prazo |
| loan-14 | Leitor Teste 14 | BC-0024 (Livro Exemplo 14) | 15/12/2026 | 0 | 29/12/2026 | — | **atrasado** (6 dias) |
| loan-15 | Leitor Teste 15 | BC-0025 (Livro Exemplo 15) | 18/12/2026 | 0 | 01/01/2027 | — | **atrasado** (3 dias) |
| loan-16 | Leitor Teste 16 | BC-0026 (Livro Exemplo 16) | 20/12/2026 | 0 | 03/01/2027 | — | **atrasado** (1 dia) |
| loan-17 | Leitor Teste 08 | BC-0017 (Livro Exemplo 08) | 21/12/2026 | 0 | 04/01/2027 | 01/01/2027 | devolvido no prazo |
| loan-18 | Leitor Teste 09 | BC-0018 (Livro Exemplo 08) | 25/12/2026 | 0 | 08/01/2027 | 02/01/2027 | devolvido no prazo |
| loan-19 | Leitor Teste 19 | BC-0006 (Livro Exemplo 03) | 28/12/2026 | 0 | 11/01/2027 | — | em dia |
| loan-20 | Leitor Teste 01 | BC-0001 (Livro Exemplo 01) | 29/12/2026 | 0 | 12/01/2027 | — | em dia |
| loan-21 | Leitor Teste 01 | BC-0003 (Livro Exemplo 02) | 30/12/2026 | 0 | 13/01/2027 | — | em dia |
| loan-22 | Leitor Teste 20 | BC-0029 (Livro Exemplo 19) | 31/12/2026 | 0 | 14/01/2027 | — | em dia |
| loan-23 | Leitor Teste 01 | BC-0005 (Livro Exemplo 03) | 01/01/2027 | 0 | 15/01/2027 | — | em dia |
| loan-24 | Leitor Teste 21 | BC-0030 (Livro Exemplo 20) | 02/01/2027 | 0 | 16/01/2027 | — | em dia |
| loan-25 | Leitor Teste 22 | BC-0009 (Livro Exemplo 05) | 03/01/2027 | 0 | 17/01/2027 | — | em dia |
| loan-26 | Leitor Teste 19 | BC-0031 (Livro Exemplo 21) | 03/01/2027 | 0 | 17/01/2027 | — | em dia |

Livros, exemplares e leitores aparecem como cadastrados 90 dias antes da âncora (06/10/2026). Os empréstimos em dia vencem no mínimo 7 dias depois da âncora, então continuam em dia durante toda a semana da âncora.

Exemplo: o relatório de 07/12/2026 a 03/01/2027 tem 16 empréstimos, 9 devoluções (6 no prazo, 3 com atraso, taxa de atraso 33,3%), 3 renovações e 4 atrasados no dia 04/01/2027.

## Telas

| Tela | Endereço | O que faz |
| ---- | -------- | --------- |
| Painel | `/` | Números do dia: empréstimos em aberto, atrasados, devoluções de hoje e empréstimos de hoje; lista de atrasados com o botão **Devolver**. |
| Livros | `/livros` | Lista com busca por título ou autor, exemplares e quantos estão disponíveis. |
| Livro | `/livros/[id]` | Dados do livro, exemplares com estado e situação (disponível, ou com quem está e até quando), link **Emprestar** e formulário para adicionar exemplar. |
| Novo / editar livro | `/livros/novo`, `/livros/[id]/editar` | Formulário de livro. |
| Leitores | `/leitores` | Lista com busca por nome ou telefone, empréstimos em aberto e atrasados. |
| Leitor | `/leitores/[id]` | Dados do leitor, histórico de empréstimos com **Devolver**/**Renovar** e link para novo empréstimo. |
| Novo / editar leitor | `/leitores/novo`, `/leitores/[id]/editar` | Formulário de leitor (telefone com máscara). |
| Empréstimos | `/emprestimos?status=` | Lista com filtros (todos, em aberto, atrasados, devolvidos) e botões conforme a situação: **Devolver** para o que não foi devolvido; **Renovar** só para o que está em dia e tem menos de 2 renovações. |
| Novo empréstimo | `/emprestimos/novo` | Escolha do leitor (indica quem está bloqueado e por quê) e de um exemplar disponível. |
| Relatórios | `/relatorios?from=&to=` | Escolha do período (padrão: mês atual em Brasília), tabelas do relatório e botão **Exportar CSV**. |

Os formulários mostram as mensagens de erro da API: uma mensagem em um parágrafo, várias em lista. O CSV é gerado no navegador, separado por `;`, em UTF-8 com BOM e com vírgula decimal, para abrir direto no Excel em português.

As páginas buscam os dados no servidor (Server Components, dentro de `<Suspense>`, já que o projeto usa Cache Components); formulários e botões são client components que chamam a API e atualizam a página com `router.refresh()`.

## Limitações conhecidas

- **Dados em memória:** tudo se perde ao reiniciar a API, que volta ao seed. Não há banco de dados nem persistência.
- **Sem login, usuários ou permissões:** qualquer pessoa com acesso à rede pode usar a API e a interface.
- **Fora do escopo, por decisão:** reservas e fila de espera, multas, categorias e busca avançada, baixa ou inventário de exemplares e notificações.
- A interface não altera o estado (`condition`) de um exemplar depois de criado; a rota `PATCH /copies/:id` existe na API.
- A interface não confirma antes de **Devolver**: a devolução é registrada no clique.
- Endereços de registros inexistentes (ex.: `/livros/book-999`) mostram a página "não encontrado", mas com status HTTP 200, porque o conteúdo é transmitido depois do cabeçalho da página (streaming).
- `NEXT_PUBLIC_API_URL` é embutida no build do web; trocar a URL da API exige um novo build.
- Uma única instância da API: rodar duas instâncias resultaria em dois conjuntos de dados independentes.

## Licença

MIT. Veja [LICENSE](LICENSE).
