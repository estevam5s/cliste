import type { Metadata } from 'next';
import { ListaLegal, AberturaLegal } from '@/components/legal/documentos';
import { Footer } from "@/components/footer";
import { GlassmorphismNav } from "@/components/glassmorphism-nav";

const TITULO = 'Documentos legais', TEXTO = 'Termos, privacidade, cookies, segurança e SLA do Cliste, em linguagem direta.';
export const metadata: Metadata = { title: TITULO, description: TEXTO, alternates: { canonical: '/legal' }, openGraph: { title: TITULO, description: TEXTO, url: '/legal', type: 'website', images: ['/compartilhar.png'] } };

export default function Pagina() {
  return <div className="min-h-screen overflow-x-clip bg-black text-white"><GlassmorphismNav /><main className="pt-28"><AberturaLegal titulo={TITULO} texto={TEXTO} /><ListaLegal /></main><Footer /></div>;
}
