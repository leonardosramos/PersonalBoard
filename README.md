# Personal Board 📊

O **Personal Board** é um painel unificado para gestão e análise financeira inteligente. Construído do zero em arquitetura de monorepo, a aplicação conta com integrações avançadas de Open Finance para buscar extratos reais, oferecendo controle orçamentário moderno e centralizado.

🔗 **[Acessar o Projeto em Produção](https://personal-board-web.vercel.app)**

---

## 🧪 Como testar a aplicação (Aviso para Visitantes)

Este projeto foi construído para fins de portfólio e está integrado em modo **Sandbox** (ambiente de testes) com a API de Open Finance da **Pluggy**.

**É totalmente seguro criar uma conta e testar a aplicação, mas siga estas regras:**
1. Crie uma conta no sistema usando qualquer e-mail e senha (fictícios, se preferir).
2. Na hora de sincronizar os dados bancários pelo Widget, **NÃO conecte dados da sua conta bancária real**.
3. Em vez disso, selecione qualquer banco e utilize as credenciais de teste fornecidas pelo Mock Bank (Banco Simulado) da Pluggy:
   - **Usuário**: `user-ok`
   - **Senha**: `password-ok`
4. A aplicação irá sincronizar dados bancários e transações fictícias automaticamente, gerando os gráficos e insights para você ver o projeto funcionando de ponta a ponta!

*Nota: Como cada registro é vinculado ao seu ID único, seus dados gerados (mesmo que fictícios) não serão vistos por outros visitantes.*

---

## 🏗️ Arquitetura e Tech Stack

O projeto adota uma arquitetura de Monorepo utilizando [Turborepo](https://turborepo.org/), separando Front-end e Back-end para deploys distintos (Vercel e Render), mas compartilhando as mesmas raízes de desenvolvimento.

- **Frontend (`apps/web`)**: Next.js 14+ (App Router), React, Tailwind CSS, shadcn/ui. Hospedado na **Vercel**.
- **Backend (`apps/api`)**: NestJS (Framework Node.js estruturado), Prisma ORM. Hospedado no **Render**.
- **Banco de Dados**: PostgreSQL Serverless escalável hospedado na **Neon**.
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

## 🔒 Variáveis de Ambiente e Segurança

**Garantia de Segurança:** Nenhuma chave de API, segredos da Pluggy, senhas de banco de dados ou variáveis sensíveis foram commitadas neste repositório. As únicas variáveis presentes nos arquivos de configuração do GitHub referem-se a URLs públicas de roteamento do Frontend para o Backend (ex: `NEXT_PUBLIC_API_URL`).

Para rodar este projeto localmente, você precisará criar seus próprios arquivos `.env` baseados na documentação e utilizar suas próprias credenciais do banco e da Pluggy.
