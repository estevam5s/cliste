# Atualização do Banco de Dados - Onboarding

## Como aplicar a migração

### Opção 1: Através do Dashboard do Supabase (Recomendado)

1. Acesse o dashboard do Supabase: https://app.supabase.com
2. Selecione seu projeto
3. Vá em **SQL Editor** no menu lateral
4. Clique em **New Query**
5. Cole o conteúdo do arquivo `migration_onboarding.sql`
6. Clique em **Run** para executar

### Opção 2: Recriar o banco do zero

Se preferir recriar todo o banco de dados:

1. Acesse o dashboard do Supabase
2. Vá em **SQL Editor**
3. Delete todas as tabelas existentes (se houver)
4. Cole o conteúdo completo do arquivo `schema.sql`
5. Execute

## Alterações realizadas

### Tabela `profiles`

- ✅ Adicionada coluna `onboarding_completed` (BOOLEAN, default: false)
- ✅ Atualizado constraint `business_type` com novos nichos:
  - `restaurant` - Restaurante
  - `barbershop` - Barbearia
  - `beauty_salon` - Salão de Beleza
  - `gym` - Academia
  - `spa` - Spa & Massagem
  - `clinic` - Clínica/Consultório
  - `hotel` - Hotel/Pousada
  - `retail` - Loja/Comércio
  - `other` - Outro

## Fluxo de Onboarding

1. **Registro** (`/auth`) → Usuário cria conta
2. **Seleção de Nicho** (`/onboarding`) → Escolhe tipo de negócio
3. **Dashboard** (`/dashboard`) → Acessa o sistema

### Proteção de Rotas (Middleware)

- `/auth` - Redireciona para `/onboarding` se logado sem onboarding
- `/auth` - Redireciona para `/dashboard` se já completou onboarding
- `/onboarding` - Requer autenticação
- `/onboarding` - Redireciona para `/dashboard` se já completou
- `/dashboard/*` - Requer autenticação
- `/dashboard/*` - Redireciona para `/onboarding` se não completou

## Testando

1. Registre um novo usuário em `/auth`
2. Será redirecionado para `/onboarding`
3. Selecione um tipo de negócio
4. Clique em "Continuar para o Dashboard"
5. Será redirecionado para `/dashboard`

## Importante

⚠️ Usuários existentes precisarão completar o onboarding na próxima vez que fizerem login.
