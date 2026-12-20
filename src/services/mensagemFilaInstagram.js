import { construirLinkIgreja } from "./mensagemDivulgacao";

// Limite de caracteres de uma mensagem no direct do Instagram.
export const LIMITE_MENSAGEM = 1000;

// Nome do botão na página pública da igreja; se mudar lá, mude aqui.
const BOTAO = "Sou da paróquia: quero cuidar desta página";

// Versões curtas e diferentes entre si: textos idênticos em volume são lidos como spam.
// Todas convidam a própria paróquia a assumir a página (o pedido passa por aprovação).
const VERSOES = [
  (nome, paginas, plural) => `Olá! Paz e bem! 🙏

No BuscaMissa, site gratuito de horários de missa, já ${plural ? "existem páginas para" : "existe uma página para"}: ${nome}.

${paginas}

Queremos convidar vocês a cuidar ${plural ? "delas" : "dela"}. Assim, a própria paróquia atualiza horários, contatos e fotos quando precisar.

É só abrir a página e tocar em "${BOTAO}". Confirmamos o pedido e liberamos o acesso, sem custo.

Qualquer dúvida, respondam por aqui. Deus abençoe!`,

  (nome, paginas, plural) => `Paz e bem! Somos do BuscaMissa, um site gratuito que ajuda os fiéis a encontrar missas em todo o Brasil.

${plural ? "Estas comunidades já estão" : "Esta igreja já está"} por lá: ${nome}.

${paginas}

Ninguém conhece os horários melhor do que vocês! Por isso, a paróquia pode assumir a página e manter tudo em dia. Basta tocar em "${BOTAO}" e aguardar nossa confirmação.

Se preferirem, mandem as correções por aqui e nós atualizamos. 🙏`,

  (nome, paginas, plural) => `Olá, tudo bem? Quem da paróquia cuida da divulgação dos horários de missa?

O BuscaMissa é gratuito e já tem ${plural ? "as páginas" : "a página"}: ${nome}.

${paginas}

O pároco, a secretaria ou a Pascom podem assumir a gestão e editar as informações diretamente. Na página, toquem em "${BOTAO}". Nossa equipe confirma o pedido e responde por e-mail.

Que Deus abençoe a comunidade!`,

  (nome, paginas, plural) => `A paz de Cristo! 🙏

Muitos fiéis procuram na internet o horário da missa. Para ajudar, publicamos no BuscaMissa: ${nome}.

${paginas}

Gostaríamos que ${plural ? "essas páginas fossem cuidadas" : "essa página fosse cuidada"} pela própria paróquia, com horários e contatos sempre certos. Para assumir, toquem em "${BOTAO}". É gratuito, e o acesso é liberado após a nossa confirmação.

Contem conosco!`,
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
