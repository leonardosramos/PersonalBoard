# Personal Board 📊

O **Personal Board** é um painel unificado para gestão e análise financeira inteligente. Construído do zero em arquitetura de monorepo, a aplicação conta com integrações avançadas de Open Finance para buscar extratos reais, oferecendo controle orçamentário moderno e centralizado.

Versão atual: `v0.2.0` (Fase 4 do MVP - Insights Inteligentes)

---

## 🏗️ Arquitetura e Tech Stack

O projeto adota uma arquitetura de Monorepo utilizando [Turborepo](https://turborepo.org/), separando Front-end e Back-end, mas compartilhando as mesmas raízes.

- **Frontend (`apps/web`)**: Next.js 14+ (App Router), React, Tailwind CSS, shadcn/ui.
- **Backend (`apps/api`)**: NestJS (Framework Node.js estruturado), Prisma ORM (para manipulação fluida de banco de dados).
- **Banco de Dados**: PostgreSQL rodando via Docker.
- **Integrações de Terceiros**: Pluggy (Motor de Open Finance na América Latina).
- **Gerenciador de Pacotes**: `pnpm`

---

## 📂 Estrutura de Pastas

```text
/
├── apps/
│   ├── api/       # (Backend NestJS + Prisma)
│   └── web/       # (Frontend Next.js)
├── packages/      # Configurações compartilhadas (ESLint, TS, UI)
├── docker-compose.yml
└── package.json
```

---

## 🔐 Variáveis de Ambiente

> **Nota de Segurança:** As chaves de API, segredos e senhas de banco de dados não são versionadas. Elas devem ser preenchidas no arquivo `.env` dentro de `apps/api/` em cada ambiente (local, dev, prod). 
> Um arquivo com a documentação sensível foi entregue em um documento privado do projeto para o desenvolvedor.

### Banco de Dados (PostgreSQL via Docker)
As configurações devem refletir o arquivo `docker-compose.yml` e a URL de conexão do Prisma.
- **Container Name**: `personal_board_db`
- **Porta Local**: `5433`

**Exemplo de Connection String (Prisma)** (a ser colocado no `.env`):
```env
DATABASE_URL="postgresql://<USER>:<PASSWORD>@localhost:5433/<DB_NAME>?schema=public"
```

### Pluggy - Open Finance
O pacote oficial `pluggy-sdk` no backend cuida da assinatura dos JWT tokens utilizando chaves que devem estar presentes no `.env` da API.

- **PLUGGY_CLIENT_ID**: Necessário no `.env`
- **PLUGGY_CLIENT_SECRET**: Necessário no `.env`

---

## 🚀 Como Executar o Projeto

**1. Suba o banco de dados via Docker:**
Na raiz do projeto (onde está o `docker-compose.yml`), rode:
```bash
docker compose up -d
```
Verifique se a porta `5433` está mapeada.

**2. Instale as dependências:**
Na raiz do projeto, instale tudo via `pnpm`:
```bash
pnpm install
```

**3. Gere o Prisma Client (Backend):**
Caso as tabelas não estejam geradas, você pode empurrar o schema mais recente (destrutivo no dev):
```bash
cd apps/api
npx prisma db push
```

**4. Rode o ambiente de desenvolvimento unificado:**
Na raiz do monorepo, utilize o Turbo para iniciar tanto o Front quanto o Back:
```bash
pnpm dev
```
Isso levantará:
- **Web (Next.js)**: `http://localhost:3000`
- **API (NestJS)**: `http://localhost:3000/api` (as rotas variam dependendo da configuração no main.ts, geralmente 3001)

---

## 📚 Funcionalidades Construídas (Fases do MVP)

1. **Fase 1: Infraestrutura e Banco**: Setup do Monorepo, Docker, Prisma, e scaffolding do Nest.js. Migrações da estrutura de `User`, `Account`, `Category`, `Transaction`. Autenticação JWT estática provisória.
2. **Fase 2: Telas e Layout**: Layout elegante (Dark/Light mode, Shadcn), roteamento do Next.js (protegido por middleware de token falso). Páginas de `Contas`, `Extrato`, `Analytics`, e `Dashboard`.
3. **Fase 3: Integração Pluggy**: Implementação real. Tabela de `OpenFinanceConnection`, webhook flow de criação de item e Token. Mecanismo robusto de Upsert no banco (método `fetchAllTransactions`) que previne duplicação de contas. Widgets funcionais habilitados com modo Sandbox na listagem de contas, além do botão de sincronização manual.
4. **Fase 4: Inteligência & Insights**: Auto-categorização baseada nos metadados do Open Finance, geração de alertas "Rule-based" (maior gasto, tendências de despesa) e reestruturação do Dashboard para comportar a linha do tempo de insights e gráficos (Evolução de Fluxo de Caixa).

## Próximos Passos (Fase 5 - Final)
- **Polimento e Lançamento**: Realizar refinamentos visuais, auditoria de rotas vazando dados e fechar bugs em casos extremos antes de subir para Produção (Deploy).
