import { construirLinkIgreja } from "./mensagemDivulgacao";

// Limite de caracteres de uma mensagem no direct do Instagram.
export const LIMITE_MENSAGEM = 1000;

// Nome do botão na página pública da igreja; se mudar lá, mude aqui.
const BOTAO = "Sou da paróquia: quero cuidar desta página";

// Versões curtas e diferentes entre si: textos idênticos em volume são lidos como spam.
// Todas convidam a própria paróquia a assumir a página (o pedido passa por aprovação).
const VERSOES = [
  (nome, paginas, plural) => `Olá! Paz e bem! 🙏

Criamos ${plural ? "páginas" : "uma página"} no BuscaMissa com os horários de missa e outras informações: ${nome}.

${paginas}

Gostaríamos de convidá-los a conferir se os dados estão corretos. A própria paróquia também pode cuidar ${plural ? "das páginas" : "da página"}: é só tocar em "${BOTAO}". Se preferirem, mandem as correções por aqui e nós atualizamos.

O BuscaMissa é uma plataforma gratuita, criada para ajudar os fiéis a encontrar missas e igrejas em todo o Brasil.

Se gostarem da iniciativa, acompanhem @buscamissa e compartilhem com a comunidade.

Que Deus abençoe a todos! 🙏`,

  (nome, paginas, plural) => `Paz e bem! Somos do BuscaMissa, uma plataforma gratuita que ajuda os fiéis a encontrar horários de missa em todo o Brasil.

${plural ? "Estas comunidades já têm página" : "Esta igreja já tem uma página"} por lá: ${nome}.

${paginas}

Podem conferir se está tudo certo? Ninguém conhece os horários melhor do que vocês! Por isso, a paróquia pode assumir a página e manter tudo em dia: basta tocar em "${BOTAO}" e aguardar nossa confirmação.

Se algo estiver desatualizado, também podem nos avisar por aqui. Teremos a maior alegria em corrigir! 🙏`,

  (nome, paginas, plural) => `Olá, tudo bem? Quem da paróquia cuida da divulgação dos horários de missa?

Publicamos no BuscaMissa, que é gratuito, ${plural ? "as páginas" : "a página"}: ${nome}.

${paginas}

Gostaríamos que vocês conferissem os horários e as demais informações. O pároco, a secretaria ou a Pascom podem assumir a gestão e editar tudo diretamente, tocando em "${BOTAO}". Nossa equipe confirma o pedido e responde por e-mail.

Se gostarem do projeto, ficaremos felizes se puderem compartilhar com os fiéis.

Que Deus abençoe toda a comunidade!`,

  (nome, paginas, plural) => `A paz de Cristo! 🙏

Muitos fiéis procuram na internet o horário da missa. Para ajudar, criamos no BuscaMissa: ${nome}.

${paginas}

Encontraram alguma informação desatualizada ou que possa ser complementada? A própria paróquia pode assumir ${plural ? "as páginas" : "a página"} e manter tudo sempre certo: toquem em "${BOTAO}". É gratuito, e o acesso é liberado após a nossa confirmação.

Acompanhem nosso trabalho em @buscamissa e contem conosco!`,
];

/** A versão depende da igreja, para o texto não mudar se a página recarregar. */
export const gerarMensagemFila = (item) => {
  const { igrejas } = item;
  const versao = VERSOES[igrejas[0].id % VERSOES.length];

  // Com muitas comunidades no mesmo perfil, lista quantas couberem no limite.
  for (let qtd = igrejas.length; qtd >= 1; qtd--) {
    const listadas = igrejas.slice(0, qtd);
    const restantes = igrejas.length - qtd;
    const nome =
      listadas.map((i) => i.nome).join(", ") +
      (restantes ? ` e mais ${restantes} comunidade${restantes > 1 ? "s" : ""}` : "");
    const paginas = listadas
      .map((i) => `📍 ${construirLinkIgreja({ slug: i.slug, endereco: { uf: i.uf, cidadeSlug: i.cidadeSlug } })}`)
      .join("\n");
    const texto = versao(nome, paginas, igrejas.length > 1);
    if (texto.length <= LIMITE_MENSAGEM || qtd === 1) return texto;
  }
};

const ehCelular = () =>
  navigator.userAgentData?.mobile ?? /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

/** ig.me abre o app no celular, mas devolve erro no computador. */
export const urlDirect = (perfil) =>
  `${ehCelular() ? "https://ig.me/m/" : "https://www.instagram.com/m/"}${encodeURIComponent(perfil)}`;

export const urlPerfil = (perfil) => `https://www.instagram.com/${encodeURIComponent(perfil)}/`;
