<div align="center">

<img src="public/brand/cliste-icon.svg" alt="Cliste" width="112" />

# Cliste

**Agenda por barbeiro, caixa do dia, comissões, ficha do cliente e atendimento no WhatsApp: o sistema da barbearia, do primeiro horário ao fechamento do caixa.**

O Cliste é um SaaS **só para barbearias**. O dono cadastra serviços e barbeiros, marca os horários numa agenda com uma
coluna por cadeira, fecha cada atendimento com a forma de pagamento e o sistema calcula sozinho faturamento, ticket
médio, comissão de cada barbeiro e quem parou de voltar. Tudo roda em Next.js na Vercel, com banco e login no
Supabase, cobrança pela Stripe e proteção anti-robô da Cloudflare.

[Site](https://cliste-five.vercel.app) · [Entrar no painel](https://cliste-five.vercel.app/auth) · [Planos](https://cliste-five.vercel.app/planos) · [Pedir acesso](https://cliste-five.vercel.app/contato?assunto=acesso)

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Framer Motion](https://img.shields.io/badge/Framer_Motion-0055FF?style=flat-square&logo=framer&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=flat-square&logo=supabase&logoColor=white)
![Stripe](https://img.shields.io/badge/Stripe-635BFF?style=flat-square&logo=stripe&logoColor=white)
![Cloudflare](https://img.shields.io/badge/Turnstile-F38020?style=flat-square&logo=cloudflare&logoColor=white)
![Upstash](https://img.shields.io/badge/Upstash_Redis-00E9A3?style=flat-square&logo=upstash&logoColor=black)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white)

</div>

> **Vai continuar o projeto (pessoa ou agente de IA)?** Leia [Regras para quem vai mexer](#regras-para-quem-vai-mexer)
> antes da primeira mudança. O volume do projeto é exFAT (sem links simbólicos), o deploy é pela CLI e o site público
> tem layout próprio que não deve ser redesenhado.

---

## Sumário

1. [Em números](#em-números)
2. [Como funciona em 30 segundos](#como-funciona-em-30-segundos)
3. [Funcionalidades](#funcionalidades)
4. [Planos](#planos)
5. [Arquitetura](#arquitetura)
6. [Um atendimento de ponta a ponta](#um-atendimento-de-ponta-a-ponta)
7. [Stack](#stack)
8. [Estrutura do repositório](#estrutura-do-repositório)
9. [Rotas](#rotas)
10. [Banco de dados](#banco-de-dados)
11. [API](#api)
12. [Usuários e permissões](#usuários-e-permissões)
13. [Segurança](#segurança)
14. [Design do painel](#design-do-painel)
15. [Configuração e segredos](#configuração-e-segredos)
16. [Rodar localmente](#rodar-localmente)
17. [Publicar](#publicar)
18. [Testes e checklist de entrega](#testes-e-checklist-de-entrega)
19. [Problemas comuns](#problemas-comuns)
20. [Perguntas frequentes](#perguntas-frequentes)
21. [Regras para quem vai mexer](#regras-para-quem-vai-mexer)
22. [Licença](#licença)

---

## Em números

Conferidos no código em 17/12/2026.

| Item | Quantidade |
|---|---|
| Telas do painel da barbearia | 11 (Visão geral, Agenda, Clientes, Atendimento, Serviços, Barbeiros, Financeiro, Relatórios, Integrações, Meu plano, Configurações) |
| Seções do painel admin | 15 (13 em `/admin` mais Contatos e Marca) |
| Páginas públicas | 9 (início, planos, contato, privacidade, termos, login, nova senha, 2FA e 404) |
| Rotas de API | 21 (12 do admin, 9 de cobrança, acesso, contato e métricas) |
| Formas de pagamento no caixa | 4 (Pix, dinheiro, crédito, débito) |
| Status de agendamento | 5 (agendado, confirmado, concluído, cancelado, faltou) |
| Exportações em CSV | 6 (agenda, clientes, comissões, caixa, fechamento diário, lançamentos) |
| Planos | 4 assináveis (Inicial grátis, Starter, Pro, Enterprise) |
| Código TypeScript | ~12,9 mil linhas em `app/`, `components/`, `lib/` e `hooks/` |

---

## Como funciona em 30 segundos

1. O dono entra em `/auth` (não há cadastro aberto: o acesso é pedido em `/contato`).
2. Cadastra os **serviços** (preço e duração) e os **barbeiros** (com o percentual de comissão).
3. Marca horários na **Agenda**: ao escolher o serviço, o preço e o tempo de cadeira entram sozinhos, e o sistema avisa se o barbeiro já está ocupado.
4. Ao **concluir** um atendimento, escolhe a forma de pagamento. A partir daí o valor entra no **Caixa**, na comissão do barbeiro, na ficha do cliente e nos **Relatórios**.
5. Cliente novo vira ficha automaticamente (casando pelos últimos 8 dígitos do telefone). Confirmação e lembrete saem pelo WhatsApp com um clique.

Não existe dado de exemplo: todo número do painel é calculado a partir da agenda da própria barbearia.

---

## Funcionalidades

### Operação

| Tela | O que faz |
|---|---|
| **Visão geral** | Faturamento do mês com variação sobre o mês anterior, receita diária dos últimos 30 dias, "Hoje na cadeira" com conclusão rápida e WhatsApp, ticket médio, clientes novos, faltas, receita x comissões em 6 meses, próximos 7 dias, serviços mais vendidos, ranking da equipe e checklist de primeiros passos |
| **Agenda** | Visões Dia (uma coluna por barbeiro, clique no horário livre para marcar, linha do "agora"), Semana e Lista; filtros por barbeiro e status; detecção de conflito; CSV; `?novo=1` abre o formulário |
| **Clientes** | Segmentos Todos, VIP, Recorrentes, Sumidos e Novos; histórico de cortes, total gasto, frequência ("volta a cada X dias"); mensagem de volta pronta para quem sumiu; busca por `?q=` |
| **Atendimento** | Caixa de entrada das conversas (WhatsApp e Instagram), respostas rápidas, agendar direto da conversa e salvar como cliente |

### Barbearia

| Tela | O que faz |
|---|---|
| **Serviços** | Catálogo por categoria (corte, barba, combo, química...), ativar e pausar, catálogo padrão de 8 serviços em um clique |
| **Barbeiros** | Produção, comissão, clientes e horas de cada barbeiro, mês atual ou anterior, CSV de comissões |
| **Financeiro** | Hoje, semana, mês ou mês passado; entradas, comissões, líquido e ticket; atendimentos em aberto para fechar; divisão por forma de pagamento; fechamento por dia |
| **Relatórios** | Mapa de calor dia x hora, horário de pico, taxa de retorno, faltas e cancelamentos por mês, receita por categoria, origem dos clientes |

### Conta

| Tela | O que faz |
|---|---|
| **Integrações** | Número do WhatsApp, link de agendamento para a bio, exportação `.ics` (Google Agenda, Apple, Outlook) dos próximos 60 dias, CSVs, pedido de ativação da API oficial do WhatsApp |
| **Meu plano** | Plano atual, status, renovação, portal de pagamento da Stripe e troca de plano com chave mensal/anual |
| **Configurações** | Dados da barbearia, horário de funcionamento, atendente de IA (tom e idioma), modelos de mensagem com prévia, formas de pagamento, notificações, troca de senha e sair de todos os aparelhos |

### Painel admin (`/admin`)

Visão geral (MRR, ARR, conversão, barbearias por plano, cadastros em 6 meses), Barbearias (trocar plano e excluir
conta), Assinaturas, Planos, Financeiro da plataforma, Cupons da Stripe, Permissões por plano, Visitantes com globo 3D,
Logs e tentativas suspeitas, Monitoramento dos serviços, SEO com prévia do Google, chaves de API, Backup (exportar e
restaurar), Contatos do site e Marca.

### Site público

Página inicial, planos, contato (pedido de acesso, Enterprise e suporte), privacidade e termos (LGPD), banner de
cookies com consentimento por categoria (essenciais, medição, marketing). Medição e marketing só carregam depois do aceite.

---

## Planos

Valores em reais. O anual custa o mensal x 12 com 20% de desconto. Planos pagos têm 7 dias de teste e reembolso
integral em até 7 dias após a cobrança. Preços e IDs da Stripe ficam na tabela `plans`; os textos de venda, em `lib/plans-copy.ts`.

| Plano | Mensal | Anual | Para quem |
|---|---|---|---|
| Inicial | Grátis | Grátis | Barbeiro que trabalha sozinho: 1 barbeiro, 40 agendamentos e 50 clientes novos por mês |
| Starter | R$ 79 | R$ 758 | Barbearia de bairro com 2 ou 3 cadeiras |
| **Pro** | R$ 197 | R$ 1.890 | Barbearia cheia: até 10 barbeiros, 2 unidades, IA no WhatsApp e relatórios |
| Enterprise | R$ 497 | R$ 4.771 | Redes e franquias: tudo ilimitado, sua marca e SLA |

As contas listadas em `ADMIN_EMAILS` usam o **Enterprise** sem cobrança (a API `/api/subscription` devolve o plano
para elas sem consultar a Stripe).

---

## Arquitetura

```
 Navegador (site, painel da barbearia, painel admin)
              │ HTTPS
              ▼
 ┌──────────────────────────────────────┐        ┌───────────────────────────────┐
 │ Vercel · Next.js 16 (App Router)      │  SQL   │ Supabase                      │
 │ páginas React + rotas /api/*          │◄──────►│ Postgres com RLS por user_id  │
 │ middleware: sessão e rotas protegidas │        │ Auth (e-mail e senha)         │
 └───────┬───────────────┬───────────────┘        │ Realtime (agenda ao vivo)     │
         │               │                        └───────────────────────────────┘
         │ checkout,     │ verificação do token
         │ portal,       │ anti-robô
         │ webhook       ▼
         ▼          Cloudflare Turnstile          Upstash Redis (rate limit)
      Stripe
```

**Princípios**

- **O painel lê o banco direto com a chave pública** e as políticas de RLS garantem que cada barbearia só vê o que é dela (`user_id = auth.uid()`).
- **O que exige segredo passa pelo servidor**: Stripe, admin, backup, Turnstile e métricas usam a `service_role` só nas rotas `/api/*`.
- **Dados da barbearia que não têm tabela própria** ficam no `user_metadata` do Supabase Auth (`shop` e `integrations`), gravados com `supabase.auth.updateUser`.
- **O vínculo do agendamento com serviço, barbeiro e pagamento** fica num bloco oculto no fim de `appointments.notes` (`[[cliste:{...}]]`), lido e escrito por `splitNotes` e `joinNotes` em `lib/barber.ts`.

---

## Um atendimento de ponta a ponta

| Etapa | Onde | O que acontece |
|---|---|---|
| 1. Marcar | `components/dash/appointment-form.tsx` | Serviço preenche preço e duração; conflito de barbeiro é avisado; cliente é encontrado pelo telefone ou criado em `leads` |
| 2. Confirmar | `WhatsAppButton` | Abre o WhatsApp com o modelo de confirmação preenchido (`{cliente}`, `{servico}`, `{data}`, `{hora}`...) |
| 3. Concluir | `setStatus(..., "concluido", pagamento)` | Exige a forma de pagamento e grava no bloco `[[cliste:...]]` |
| 4. Somar | `useBarberData` + `revenueOf` | Caixa, comissão (percentual do barbeiro), ficha do cliente e relatórios recalculam na hora, inclusive em outras abas abertas (Realtime) |

---

## Stack

| Camada | Tecnologia |
|---|---|
| Aplicação | Next.js 16 (App Router, Turbopack), React 19, TypeScript |
| Interface | Tailwind CSS 4, framer-motion, Radix UI, lucide-react, react-hot-toast, @number-flow/react, canvas-confetti |
| Gráficos | SVG próprio em `components/dash/ui.tsx` (área, barras, rosca, medidor, sparkline), react-globe.gl no admin |
| Banco e login | Supabase: Postgres com RLS, Auth, Realtime (`@supabase/ssr` e `supabase-js`) |
| Cobrança | Stripe: checkout com teste de 7 dias, portal do cliente, webhook idempotente, cupons |
| Proteção | Cloudflare Turnstile no login, Upstash Redis para rate limit (com fallback em memória) |
| Hospedagem | Vercel |

---

## Estrutura do repositório

```
cliste/
├── app/
│   ├── page.tsx                 site público (layout original)
│   ├── planos/ contato/ privacidade/ termos/
│   ├── auth/                    login, nova senha (reset) e callback
│   ├── 2fa/                     segundo fator do admin
│   ├── dashboard/               painel da barbearia (layout.tsx = menu lateral e topo)
│   ├── admin/                   painel admin (reaproveita o layout do painel)
│   ├── api/                     rotas de servidor (admin, checkout, webhook, portal...)
│   ├── icon.svg icon.png apple-icon.png favicon.ico manifest.ts sitemap.ts robots.ts
│   └── globals.css              tokens do site + design system do painel (.cl-dash, .sx-*)
├── components/
│   ├── dash/                    kit do painel (ui.tsx) e formulário de agendamento
│   ├── admin/                   globo de visitantes
│   ├── auth/turnstile.tsx       widget anti-robô (render explícito)
│   ├── brand/logo.tsx           LogoMark e Logo
│   ├── ui/pricing.tsx           tabela de planos (mensal/anual, confete, NumberFlow)
│   └── *.tsx                    seções do site público
├── lib/
│   ├── barber.ts                tipos, formatação BRL, status, hooks de dados, CSV, configurações
│   ├── admin-tabs.ts            seções do admin (página e menu lateral)
│   ├── billing-server.ts        Stripe, cliente admin do Supabase, ADMIN_EMAILS
│   ├── plans-copy.ts            textos dos planos para barbearia
│   ├── rate-limit.ts turnstile.ts tfa.ts audit.ts apikeys.ts
│   └── supabase.ts
├── public/brand/                logo (claro, escuro, ícone e monocromático)
├── public/globe/                texturas do globo do admin
├── supabase/schema.sql          esquema base
└── middleware.ts                protege /dashboard, /admin e redireciona /auth
```

---

## Rotas

| Rota | Acesso | Conteúdo |
|---|---|---|
| `/` `/planos` `/contato` `/privacidade` `/termos` | público | site |
| `/auth` `/auth/reset` | público | login e nova senha (não há cadastro aberto) |
| `/dashboard/*` | dono da barbearia | painel |
| `/admin` `/admin/feedback` `/admin/marca` | e-mails em `ADMIN_EMAILS` | painel admin; seções por hash (`/admin#users`, `/admin#finance`...) |
| `/sitemap.xml` `/robots.txt` `/manifest.webmanifest` | público | gerados pelo Next |

---

## Banco de dados

Supabase, todas as tabelas com RLS por `user_id`.

| Tabela | Uso |
|---|---|
| `services` | catálogo: nome, categoria, preço, duração, ativo |
| `professionals` | barbeiros: nome, função, telefone, comissão (%), ativo |
| `leads` | clientes: nome, e-mail, telefone, status, origem, valor, observações |
| `appointments` | agenda: cliente, data e hora, status, valor, observações com o bloco `[[cliste:...]]` |
| `conversations` | atendimento: canal, status, última mensagem |
| `profiles` | dados da conta: nome, barbearia, tipo de negócio |
| `plans` `subscriptions` | planos (preços, IDs da Stripe, limites) e assinatura de cada conta |
| `payment_events` `cancellation_feedback` | eventos da Stripe e motivo de cancelamento |
| `seo_settings` `brand_settings` `feedback` | SEO, marca e mensagens do site (admin) |

---

## API

| Rota | Método | Para quê |
|---|---|---|
| `/api/checkout` | POST | cria a sessão de checkout da Stripe (teste de 7 dias) |
| `/api/portal` | POST | abre o portal de pagamento da Stripe |
| `/api/subscription` | GET | plano e assinatura da conta logada (Enterprise para admins) |
| `/api/webhook` | POST | eventos da Stripe, idempotente, com assinatura verificada |
| `/api/auth/turnstile` | POST | valida o token do Turnstile no servidor |
| `/api/feedback` | POST | mensagens do formulário de contato |
| `/api/track` | POST | visitas do site (só com consentimento de medição) |
| `/api/v1/stats` | GET | números da plataforma para outros sistemas (header `x-api-key`) |
| `/api/admin/*` | GET/POST | backup, marca, contatos, financeiro, monitoramento, chaves, logs, permissões, cupons, SEO, visitantes |

Toda rota `/api/admin/*` exige o token do Supabase de um e-mail em `ADMIN_EMAILS` e registra tentativas negadas no log.

---

## Usuários e permissões

| Papel | Como é definido | O que acessa |
|---|---|---|
| Dono da barbearia | conta no Supabase Auth | `/dashboard/*`, só os próprios dados (RLS) |
| Administrador | e-mail em `ADMIN_EMAILS` / `NEXT_PUBLIC_ADMIN_EMAILS` | tudo acima, `/admin/*` e plano Enterprise sem cobrança |

O admin passa por um segundo fator (`/2fa`) antes de abrir o painel. As credenciais da conta admin ficam em
`credenciais-admin.txt` e `credenciais.txt`, que estão no `.gitignore` e nunca vai para o repositório.

---

## Segurança

- **Login**: Turnstile em render explícito, validado no servidor; recuperação de senha por e-mail com link para `/auth/reset`.
- **Rate limit** com Upstash Redis nas rotas sensíveis (fallback em memória se o Redis cair).
- **RLS** em todas as tabelas; `service_role` e chaves da Stripe só no servidor.
- **Webhook da Stripe** com verificação de assinatura e processamento idempotente.
- **Cabeçalhos**: CSP, HSTS e afins em `next.config.mjs`.
- **LGPD**: cookies por categoria (`components/cookie-consent.tsx`); Google Analytics, Tag Manager, Speed Insights e o rastreio de visitas só carregam com consentimento.
- **Auditoria**: ações do admin e acessos negados vão para o log (`lib/audit.ts`), com detecção de tentativas repetidas por IP.

---

## Design do painel

O painel e o admin seguem o design system de `dashboard.md` com a paleta do site: preto, cinza-ardósia e branco.

- Tokens em `.cl-dash` (`app/globals.css`): painéis de 22px com linha interna, botão principal branco, "placa de metal" prateada para o número principal e cores de dinheiro (`--sx-in` entradas, `--sx-out` saídas, `--sx-saved`, `--sx-extra`).
- **Menu lateral no estilo do Supabase**: fica recolhido em ícones, abre por cima do conteúdo ao passar o mouse e tem um botão no topo para fixar aberto (preferência salva em `localStorage`, chave `cliste-rail-pinned`).
- Animações curtas (`sx-rise`, `sx-pop`, `sx-bar`, contadores) respeitando `prefers-reduced-motion`.
- Atalhos: `⌘K` busca cliente, `N` novo agendamento, `G` + `V/A/C/F` navega.

---

## Configuração e segredos

Copie `.env.example` para `.env` e preencha. **Nunca** faça commit do `.env`.

| Variável | Onde | Para quê |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` `NEXT_PUBLIC_SUPABASE_ANON_KEY` | cliente e servidor | conexão com o Supabase |
| `SUPABASE_URL` `SUPABASE_SERVICE_ROLE` (`SUPABASE_SERVICE_ROLE_KEY`) | só servidor | rotas admin e webhook |
| `STRIPE_SECRET_KEY` `STRIPE_WEBHOOK_SECRET` | só servidor | cobrança |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` `TURNSTILE_SECRET_KEY` | cliente / servidor | anti-robô no login |
| `UPSTASH_REDIS_REST_URL` `UPSTASH_REDIS_REST_TOKEN` | só servidor | rate limit |
| `ADMIN_EMAILS` `NEXT_PUBLIC_ADMIN_EMAILS` | servidor / cliente | quem é administrador |
| `NEXT_PUBLIC_APP_URL` `VITE_SITE_URL` | servidor | URL pública (retorno da Stripe, e-mails) |
| `APP_NAME` `NEXT_PUBLIC_APP_NAME` `TRIAL_DAYS` | ambos | nome e dias de teste |

Na Cloudflare, o widget do Turnstile precisa listar os hostnames do site (produção, `localhost` e `127.0.0.1`).
No Supabase, `https://SEU-DOMINIO/auth/callback` precisa estar nas URLs de redirecionamento para a recuperação de senha.

---

## Rodar localmente

```bash
# o volume do projeto é exFAT: sem links simbólicos
npm install --no-bin-links --legacy-peer-deps
node node_modules/next/dist/bin/next dev -p 2190
```

Abra http://localhost:2190. Para conferir tipos: `node node_modules/typescript/bin/tsc --noEmit -p .`
(há erros antigos de tipagem em `app/api/*`; o build usa `ignoreBuildErrors`).

---

## Publicar

A Vercel (plano Hobby) não publica a partir de repositório **privado de organização**, então o deploy é pela CLI:

```bash
vercel deploy --prod --yes --token "$VERCEL_TOKEN"    # com VERCEL_ORG_ID e VERCEL_PROJECT_ID do projeto
```

- O `.vercelignore` impede que `.env`, credenciais e `.sec-scan` subam.
- A Vercel instala com **pnpm**: ao mudar dependências, atualize o lockfile com `npx pnpm@9 install --lockfile-only`.
- As variáveis de ambiente de produção ficam no projeto da Vercel (veja a tabela acima).

---

## Testes e checklist de entrega

| Verificação | Esperado |
|---|---|
| `/`, `/planos`, `/contato`, `/auth`, `/sitemap.xml` | 200 |
| `/dashboard` e `/admin` sem login | redireciona para `/auth` |
| `/api/checkout` sem token | 401 |
| `/api/admin` com conta comum | 403 |
| `/api/webhook` sem assinatura | 400 |
| Rota inexistente | 404 |
| Login no navegador | Turnstile mostra "Sucesso!" e entra no painel |
| Agendamento concluído | aparece na Agenda, no Caixa, na comissão e na ficha do cliente |

---

## Problemas comuns

| Sintoma | Causa | Solução |
|---|---|---|
| Turnstile "Não foi possível conectar ao site" | hostname fora da lista do widget | adicionar o domínio no painel da Cloudflare |
| Deploy falha em `pnpm install` | `pnpm-lock.yaml` desatualizado | `npx pnpm@9 install --lockfile-only` |
| Deploy recusado "private organization repository" | plano Hobby | publicar pela CLI |
| Recuperação de senha volta com erro | `/auth/callback` fora das URLs do Supabase | incluir a URL no Supabase Auth |
| Arquivos `._*` aparecem no projeto | volume exFAT no macOS | `find . -name "._*" -not -path "./node_modules/*" -delete` |
| `/sitemap.xml` com erro 500 | arquivo estático em `public/` conflitando com `app/sitemap.ts` | manter só o gerado pelo Next |

---

## Perguntas frequentes

**Dá para criar conta pelo site?** Não, por enquanto. O site só tem login; o acesso é pedido em `/contato` e a equipe cria a conta.

**Serve para salão de beleza ou clínica?** Não. O Cliste é feito só para barbearias.

**O painel mostra dados de exemplo?** Não. Tudo é calculado da agenda real da barbearia.

**Como o cliente recebe a confirmação?** Pelo WhatsApp do próprio barbeiro, com a mensagem pronta (link `wa.me`). O envio automático depende da API oficial do WhatsApp (plano Pro).

---

## Regras para quem vai mexer

1. **Site público**: mantenha o layout original (`components/hero-section.tsx`, `glassmorphism-nav.tsx`...). Ajuste só textos e links.
2. **Painel**: use o kit de `components/dash/ui.tsx` (Page, Panel, Stat, Chip, Modal, useConfirm...) e os tokens `.cl-dash`. Nada de `window.confirm`.
3. **Sem dados falsos**: números do painel vêm do banco.
4. **Sem segredos no código**: chaves só no `.env` local e nas variáveis da Vercel.
5. **pt-BR e BRL** em toda a interface.
6. Depois de mudar algo, rode o build (`node node_modules/next/dist/bin/next build`) antes de publicar.

---

## Licença

Software proprietário. Todos os direitos reservados.
