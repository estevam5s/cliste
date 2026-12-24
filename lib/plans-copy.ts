// Texto dos planos voltado para barbearias. Os preços e IDs da Stripe continuam vindo
// da tabela `plans` do Supabase; aqui só mudamos a descrição e a lista de recursos
// exibidas no site, sem alterar o banco de produção.

export type DbPlan = {
  slug: string; name: string; description: string; billing_type: string;
  monthly_price: number; yearly_price: number; lifetime_price: number;
  highlight: boolean; cta: string; features: string[]; limits?: Record<string, number>;
};

export const PLAN_COPY: Record<string, { description: string; features: string[]; cta?: string }> = {
  inicial: {
    description: "Para o barbeiro que trabalha sozinho e quer largar o caderninho.",
    features: [
      "1 barbeiro e 1 cadeira",
      "Agenda do dia, da semana e lista",
      "Até 40 agendamentos e 50 clientes novos por mês",
      "Cadastro de serviços com preço e duração",
      "Confirmação e lembrete pelo WhatsApp em um clique",
      "Ficha do cliente com histórico de cortes",
      "Selo “feito com Cliste” no atendimento",
    ],
  },
  starter: {
    description: "Para a barbearia de bairro com 2 ou 3 cadeiras.",
    features: [
      "Tudo do Inicial, mais:",
      "Até 3 barbeiros na agenda, cada um na sua coluna",
      "Agendamentos ilimitados e 500 clientes novos por mês",
      "Comissão por barbeiro calculada sozinha",
      "Caixa do dia por forma de pagamento (Pix, dinheiro, cartão)",
      "Atendente de IA no WhatsApp, ativada sob pedido (até 1.000 conversas por mês)",
      "Clientes sumidos com mensagem de volta pronta",
      "Exportação para Google Agenda e planilhas",
      "Suporte por e-mail e chat em até 24h úteis",
    ],
  },
  pro: {
    description: "Para a barbearia cheia que quer crescer com dados e automação.",
    features: [
      "Tudo do Starter, mais:",
      "Até 10 barbeiros e 2 unidades",
      "2.500 clientes novos por mês e até 5.000 conversas com a IA, quando ativada",
      "IA treinada com seus serviços, preços e horários",
      "Relatórios de pico, retorno de clientes e faltas",
      "Fechamento de caixa e comissões em CSV",
      "API e webhooks para integrar outros sistemas",
      "Sem o selo Cliste",
      "Suporte prioritário em até 4h úteis",
    ],
  },
  enterprise: {
    description: "Para redes e franquias de barbearia com várias unidades.",
    features: [
      "Tudo do Pro, mais:",
      "Barbeiros, unidades e conversas ilimitados",
      "Painel com métricas por unidade",
      "Sua marca no sistema (logo, cores e domínio)",
      "Login corporativo e registro de auditoria",
      "Integração com ERP e sistemas da rede",
      "Gerente de conta e SLA em contrato",
      "Suporte 24/7 por chat, e-mail e telefone",
    ],
    cta: "Falar com vendas",
  },
};

export function withBarberCopy<T extends DbPlan>(plans: T[]): T[] {
  return plans.map((p) => ({ ...p, ...(PLAN_COPY[p.slug] || {}) }));
}
