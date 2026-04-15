# StockPro - Sistema de Gestao de Estoque e Compras

Sistema SaaS completo para gestao de estoque e pedidos de compra, construido com Next.js, Prisma, e Tailwind CSS.

## Funcionalidades

- **Dashboard** com KPIs, graficos de compras mensais, top produtos por valor, alertas de estoque baixo e movimentacoes recentes
- **Gestao de Produtos** - CRUD completo com categorias, fornecedores, controle de estoque minimo/maximo, localizacao no deposito
- **Fornecedores** - Cadastro com avaliacao por estrelas, CNPJ, dados de contato
- **Pedidos de Compra** - Workflow completo (rascunho > pendente > aprovado > pedido enviado > recebido), com itens de linha e calculo automatico de totais
- **Movimentacoes de Estoque** - Registro de entradas, saidas e ajustes com rastreamento completo
- **Alertas** - Deteccao automatica de estoque baixo e produtos sem estoque
- **Relatorios** - Graficos de distribuicao por categoria, top produtos, movimentacoes mensais, gastos por fornecedor

## Tech Stack

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS
- **Componentes**: Radix UI, Lucide Icons, Recharts
- **Backend**: Next.js API Routes, Prisma ORM v7
- **Banco de Dados**: SQLite (facilmente substituivel por PostgreSQL)
- **Autenticacao**: NextAuth.js v5

## Setup

```bash
npm install
npx prisma generate
npx prisma migrate dev
node --import tsx prisma/seed.mjs
npm run dev
```

Acesse http://localhost:3000

### Credenciais de teste

- **Admin**: admin@stockpro.com / admin123
- **Gerente**: gerente@stockpro.com / gerente123
