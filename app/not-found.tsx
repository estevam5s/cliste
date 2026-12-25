import type { Metadata } from 'next';
import { PaginaNaoEncontrada } from '@/components/legal/documentos';
import { Footer } from "@/components/footer";
import { GlassmorphismNav } from "@/components/glassmorphism-nav";

export const metadata: Metadata = { title: 'Página não encontrada', robots: { index: false, follow: true } };
const PAGINAS: [string, string, string][] = [
  ['/', 'Início', 'O sistema da barbearia'],
  ['/planos', 'Planos', 'Do autônomo à rede com várias unidades'],
  ['/contato', 'Contato', 'Tire uma dúvida ou peça acesso'],
  ['/auth', 'Entrar', 'Acesse o painel com a sua conta'],
];

export default function NaoEncontrada() {
  return <div className="min-h-screen overflow-x-clip bg-black text-white"><GlassmorphismNav /><main className="pt-28"><PaginaNaoEncontrada paginas={PAGINAS} /></main><Footer /></div>;
}
