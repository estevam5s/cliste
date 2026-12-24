-- =====================================================
-- MIGRAÇÃO: Adicionar onboarding_completed e atualizar business_type
-- Data: 2025-12-10
-- =====================================================

-- Adicionar coluna onboarding_completed se não existir
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'profiles' 
    AND column_name = 'onboarding_completed'
  ) THEN
    ALTER TABLE public.profiles 
    ADD COLUMN onboarding_completed BOOLEAN DEFAULT FALSE;
  END IF;
END $$;

-- Atualizar constraint do business_type para incluir novos nichos
ALTER TABLE public.profiles 
DROP CONSTRAINT IF EXISTS profiles_business_type_check;

ALTER TABLE public.profiles 
ADD CONSTRAINT profiles_business_type_check 
CHECK (business_type IN (
  'restaurant',      -- Restaurante
  'barbershop',      -- Barbearia
  'beauty_salon',    -- Salão de Beleza
  'gym',             -- Academia
  'spa',             -- Spa & Massagem
  'clinic',          -- Clínica/Consultório
  'hotel',           -- Hotel/Pousada
  'retail',          -- Loja/Comércio
  'other'            -- Outro
));

-- Comentários nas colunas
COMMENT ON COLUMN public.profiles.business_type IS 'Tipo de negócio do cliente';
COMMENT ON COLUMN public.profiles.onboarding_completed IS 'Indica se o usuário completou o processo de onboarding';
