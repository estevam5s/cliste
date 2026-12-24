// Seções do painel admin: usadas pela página /admin e pelo menu lateral.
export type AdminTab = "overview" | "users" | "subs" | "plans" | "finance" | "promotions" | "logs" | "health" | "permissions" | "seo" | "visitors" | "backup" | "apikeys";
export const ADMIN_TABS: { id: AdminTab; label: string; title: string; description: string }[] = [
  { id: "overview", label: "Visão geral", title: "Visão geral da plataforma", description: "Receita recorrente, barbearias e conversão do Cliste." },
  { id: "users", label: "Barbearias", title: "Barbearias", description: "Contas cadastradas, plano de cada uma e exclusão de conta." },
  { id: "subs", label: "Assinaturas", title: "Assinaturas", description: "Assinaturas pagas, status no Stripe e próxima renovação." },
  { id: "plans", label: "Planos", title: "Planos", description: "Preços e número de assinantes por plano." },
  { id: "finance", label: "Financeiro", title: "Financeiro da plataforma", description: "Receitas, despesas, custos e investimentos do Cliste." },
  { id: "promotions", label: "Cupons", title: "Cupons de desconto", description: "Cupons criados no Stripe e aplicados no checkout." },
  { id: "permissions", label: "Permissões", title: "Permissões por plano", description: "Limites de cada plano e o acesso efetivo de cada conta." },
  { id: "visitors", label: "Visitantes", title: "Visitantes do site", description: "Visitas por país, dispositivo e navegador." },
  { id: "logs", label: "Logs", title: "Logs e auditoria", description: "Eventos, alertas e tentativas suspeitas de acesso." },
  { id: "health", label: "Monitoramento", title: "Monitoramento", description: "Status dos serviços dos quais o Cliste depende." },
  { id: "seo", label: "SEO", title: "SEO", description: "Meta tags, Open Graph e integrações do Google." },
  { id: "apikeys", label: "API", title: "Chaves de API", description: "Acesso de outros sistemas aos números da plataforma." },
  { id: "backup", label: "Backup", title: "Backup", description: "Exportar e restaurar os dados da plataforma." },
];
