import { Suspense } from "react";
import { GlassmorphismNav } from "@/components/glassmorphism-nav";
import { Footer } from "@/components/footer";
import { ContactForm } from "./contact-form";

export const metadata = { title: "Contato · Cliste para barbearias", description: "Peça acesso ao Cliste para a sua barbearia ou fale com o suporte." };

export default function ContatoPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <GlassmorphismNav />
      <main className="mx-auto grid max-w-6xl gap-12 px-5 pb-24 pt-32 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <p className="text-sm font-[600] text-[#F2762E]">Contato</p>
          <h1 className="mt-3 text-[2.4rem] font-[730] leading-tight tracking-[-0.035em]">Vamos colocar a sua barbearia no Cliste.</h1>
          <p className="mt-4 text-[#b5ab9b]">Conte um pouco sobre a barbearia. Respondemos em até 1 dia útil pelo WhatsApp ou e-mail que você informar.</p>
          <ul className="mt-8 space-y-3 text-sm text-[#cfc6b6]">
            <li>Pedido de acesso: criamos a conta e cadastramos serviços e barbeiros com você.</li>
            <li>Enterprise: redes e franquias com várias unidades.</li>
            <li>Suporte: dúvidas de quem já usa o painel.</li>
          </ul>
        </div>
        <Suspense fallback={null}><ContactForm /></Suspense>
      </main>
      <Footer />
    </div>
  );
}
