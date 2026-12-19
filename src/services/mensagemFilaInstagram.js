import { construirLinkIgreja } from "./mensagemDivulgacao";

// Limite de caracteres de uma mensagem no direct do Instagram.
export const LIMITE_MENSAGEM = 1000;

// Versões curtas e diferentes entre si: textos idênticos em volume são lidos como spam.
const VERSOES = [
  (nome, paginas, plural) => `Olá! Paz e bem! 🙏

Criamos ${plural ? "páginas" : "uma página"} no BuscaMissa com os horários de missa: ${nome}.

Vocês poderiam conferir se está tudo certo? Se algo precisar de ajuste, é só responder por aqui.

${paginas}

O BuscaMissa é gratuito e ajuda os fiéis a encontrar missas em todo o Brasil. Deus abençoe!`,

  (nome, paginas, plural) => `Paz e bem! Somos do BuscaMissa, um site gratuito que reúne horários de missa de todo o Brasil.

${plural ? "Estas comunidades já estão" : "Esta igreja já está"} por lá: ${nome}.

${paginas}

Os horários estão atualizados? Se encontrarem algo errado, nos avisem e corrigimos com alegria. 🙏`,

  (nome, paginas, plural) => `Olá, tudo bem? Estamos conferindo os horários de missa publicados no BuscaMissa: ${nome}.

${plural ? "As páginas são estas" : "A página é esta"}:

${paginas}

Podem nos dizer se as informações estão corretas? O serviço é gratuito e queremos que os fiéis encontrem sempre o horário certo. Que Deus abençoe a comunidade!`,

  (nome, paginas, plural) => `A paz de Cristo! 🙏

Para ajudar os fiéis a encontrar a missa mais próxima, publicamos no BuscaMissa ${plural ? "as páginas" : "a página"}: ${nome}.

${paginas}

Se quiserem corrigir ou completar alguma informação, basta responder esta mensagem. É tudo gratuito. Contem conosco!`,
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
