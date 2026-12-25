/** Dados estruturados para buscadores: quem faz, o que é e onde fica. Só fatos, sem nota nem avaliação. */
const DADOS = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', '@id': 'https://cliste.sysresearch.com.br/#site', url: 'https://cliste.sysresearch.com.br', name: 'Cliste', inLanguage: 'pt-BR', publisher: { '@id': 'https://cliste.sysresearch.com.br/#autor' } },
    { '@type': 'Person', '@id': 'https://cliste.sysresearch.com.br/#autor', name: 'Estevam Souza', url: 'https://www.estevamsouza.com.br' },
    { '@type': 'SoftwareApplication', name: 'Cliste', url: 'https://cliste.sysresearch.com.br', applicationCategory: 'BusinessApplication', operatingSystem: 'Web', inLanguage: 'pt-BR', description: 'Agenda, caixa, comissões, estoque e clientes para barbearias.', author: { '@id': 'https://cliste.sysresearch.com.br/#autor' } },
  ],
};
export const DadosDoSite = () => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(DADOS).replace(/</g, '\\u003c') }} />;
