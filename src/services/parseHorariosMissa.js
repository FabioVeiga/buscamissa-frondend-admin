// Extrai missas de um texto colado (WhatsApp, site da paróquia, cartaz, tabela...).
// Cobre a recorrência semanal, as mensais ("1ª sexta do mês", "todo dia 13") e linhas com data
// ("24/12: 22h - Missa do Galo"). O que não dá para cadastrar com segurança volta em `ignoradas`.
//
// Como funciona: cada linha vira uma sequência de "eventos" (dias e horários) em ordem de
// aparição. Um dia que surge depois de um horário abre um novo grupo, então tanto
// "Terça a sexta: 19h30; Sábado: 16h" quanto "Terça a sexta às 19h30, sábado às 16h" funcionam.

import { TIPO_RECORRENCIA, ULTIMA_SEMANA, chaveMissa, diaSemanaDaData, ehSemanal, hojeIso } from "../recorrenciaMissa";

// Semana começando na segunda: facilita intervalos que "viram" o domingo ("sábado a segunda").
const ORDEM_SEMANA = [1, 2, 3, 4, 5, 6, 0];
const OBSERVACAO_MAX = 20;

const PREFIXO_DIA = { dom: 0, seg: 1, ter: 2, qua: 3, qui: 4, sex: 5, sab: 6 };
const ORDINAL_DIA = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6 }; // "2ª feira" = segunda

// minúsculo, sem acento e sem mudar o tamanho do texto (os índices valem para o original).
const normalizar = (texto) =>
    Array.from(String(texto ?? ""), (ch) => {
        if (/[–—−]/.test(ch)) return "-";
        const d = ch.normalize("NFKD").replace(/[̀-ͯ]/g, "");
        const base = d.length === ch.length ? d : ch;
        const min = base.toLowerCase();
        return min.length === base.length ? min : base;
    }).join("");

const mascarar = (texto, ini, fim) => texto.slice(0, ini) + " ".repeat(fim - ini) + texto.slice(fim);

const intervaloDeDias = (de, ate) => {
    const dias = [];
    for (let p = ORDEM_SEMANA.indexOf(de); ; p = (p + 1) % 7) {
        dias.push(ORDEM_SEMANA[p]);
        if (p === ORDEM_SEMANA.indexOf(ate)) break;
    }
    return dias;
};

// ───────────── Linhas que não são missa semanal ─────────────

const REGEX_NAO_MISSA = /\b(terco|rosario|confiss\w*|adoracao|novena|catequese|secretaria|atendimento|expediente|bencao|ladainha|reuniao|batizado|batismo|casamento|crisma)\b/;
// Mensal que não vira regra ("primeira do mês" sem o dia, "quinzenal", "dia 13" solto).
const REGEX_MENSAL = /\bdia\s+\d{1,2}\b|\b(?:do|no|todo)\s+mes\b|\bmensa\w*|\bquinzena\w*|\b15\s+em\s+15\b/;
const REGEX_SEM_MISSA = /\bnao\s+(?:ha|tem|havera|teremos|tera)\b|\bsem\s+missas?\b|\bsuspens[ao]s?\b/;

// ───────────── Horários ─────────────

const REGEX_HORA = new RegExp(
    [
        "(?<![\\d:.])(?<h1>\\d{1,2})\\s*(?:horas?|hrs|hs|h)(?![a-z])(?<m1>\\d{2}(?!\\d))?",
        "(?<![\\d:.])(?<h2>\\d{1,2})[:.](?<m2>\\d{2})(?!\\d)(?:\\s*(?:horas?|hrs|hs|h)(?![a-z]))?",
        "(?<![\\d:.])(?<h3>\\d{1,2})(?=\\s+da\\s+(?:manha|tarde|noite|madrugada))",
        "(?<![\\d:.])(?<h4>\\d{1,2})(?=\\s?[ap]\\.?\\s?m\\b)",
    ].join("|"),
    "g"
);
const REGEX_E_MEIA = /^\s*e\s+(?:(meia)\b|(30)\b(?!\s*(?:h|:|min)))/;
const REGEX_PERIODO = /^\s*(?:da\s+(manha|tarde|noite|madrugada)|([ap])\.?\s?m\b\.?)/;
// "Domingo: 7, 9 e 19h30": só o último tem o "h".
const REGEX_LISTA_ANTES_DA_HORA =
    /(?:^|:|\bas\b|\b(?:domingos?|dom|sabados?|sab|segundas?|seg|tercas?|ter|quartas?|qua|quintas?|qui|sextas?|sex|feiras?)\b\.?)\s*(\d{1,2}(?:\s*(?:,|-|\/|\be\b)\s*\d{1,2})*)\s*(?:,|-|\/|\be\b)\s*\d{1,2}\s*(?:horas?|hrs|hs|h)(?![a-z])/g;
// "às 8, 10 e 18 horas": números soltos depois de "às".
const REGEX_LISTA_APOS_AS = /\bas\s+(\d{1,2}(?:\s*(?:,|e|ou|\/|-)\s*\d{1,2})*)(?![\d:.])(?:\s*(?:horas?|hrs|hs|h)(?![a-z]))?/g;

const formatarHHMM = (h, m) => `${String(h).padStart(2, "0")}${String(m).padStart(2, "0")}`;

/** "noite: 7h" → true. O período vem antes e só há horários entre os dois ("8h da noite e 9h" não conta). */
const vemDepoisDeTardeOuNoite = (antes) => {
    const ultimo = [...antes.matchAll(/(\bda\s+)?\b(manha|tarde|noite)\b/g)].pop();
    if (!ultimo || ultimo[1] || ultimo[2] === "manha") return false;
    return /^[\s:,\-/\dhse.]*$/.test(antes.slice(ultimo.index + ultimo[0].length));
};

/** Horários do texto normalizado: [{ start, end, horario }] + os que não existem (ex.: 25h). */
const encontrarHorarios = (n) => {
    const achados = [];
    const invalidos = [];
    let trabalho = n;

    const registrar = (start, end, h, m, periodo) => {
        if (/^(tarde|noite)$/.test(periodo ?? "") || periodo === "p") {
            if (h < 12) h += 12;
        } else if (!periodo && h > 0 && h < 12 && vemDepoisDeTardeOuNoite(n.slice(0, start))) {
            h += 12;
        }
        if (h > 23 || m > 59) {
            invalidos.push(n.slice(start, end).trim());
        } else {
            achados.push({ start, end, horario: formatarHHMM(h, m) });
        }
        trabalho = mascarar(trabalho, start, end);
    };

    for (const m of n.matchAll(/(meio[\s-]?dia|meia[\s-]?noite)(\s+e\s+meia\b)?/g)) {
        registrar(m.index, m.index + m[0].length, m[0].startsWith("meio") ? 12 : 0, m[2] ? 30 : 0);
    }

    for (const m of trabalho.matchAll(REGEX_LISTA_ANTES_DA_HORA)) {
        const base = m.index + m[0].indexOf(m[1]);
        const numeros = [...m[1].matchAll(/\d{1,2}/g)];
        // Só vale em ordem crescente e em hora plausível: evita ler data ou numeração como horário.
        if (numeros.some((x, i) => Number(x[0]) < 5 || Number(x[0]) > 23 || (i > 0 && Number(x[0]) <= Number(numeros[i - 1][0])))) continue;
        numeros.forEach((x) => registrar(base + x.index, base + x.index + x[0].length, Number(x[0]), 0));
    }

    for (const m of trabalho.matchAll(REGEX_HORA)) {
        const g = m.groups;
        const h = Number(g.h1 ?? g.h2 ?? g.h3 ?? g.h4);
        let min = Number(g.m1 ?? g.m2 ?? 0);
        let fim = m.index + m[0].length;
        const meia = min === 0 ? REGEX_E_MEIA.exec(n.slice(fim)) : null;
        if (meia) {
            min = 30;
            fim += meia[0].length;
        }
        let periodo = null;
        const p = REGEX_PERIODO.exec(n.slice(fim));
        if (p) {
            periodo = p[1] ?? p[2];
            fim += p[0].length;
        }
        registrar(m.index, fim, h, min, periodo);
    }

    // "às 19 e 30" = 19h30 (30 não é hora).
    for (const m of trabalho.matchAll(/\bas\s+(\d{1,2})\s+e\s+30\b(?!\s*(?:h|:))/g)) {
        registrar(m.index + m[0].indexOf(m[1]), m.index + m[0].length, Number(m[1]), 30);
    }

    for (const m of trabalho.matchAll(REGEX_LISTA_APOS_AS)) {
        const base = m.index + m[0].indexOf(m[1]);
        for (const num of m[1].matchAll(/\d{1,2}/g)) {
            registrar(base + num.index, base + num.index + num[0].length, Number(num[0]), 0);
        }
    }

    return { achados: achados.sort((a, b) => a.start - b.start), invalidos };
};

// ───────────── Intervalos de horário e outras atividades ─────────────

const REGEX_ENTRE_INTERVALO = /^\s*(?:as|ate(?:\s+as)?|a)\s*$/;
const DURACAO_MAX_MISSA = 120; // minutos; acima disso é expediente, adoração...
const minutos = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(2));

/**
 * "19h às 20h" é uma missa com hora para acabar; "8h às 12h" é horário de atendimento.
 * Devolve só os inícios, ou { expediente: true }.
 */
const resolverIntervalos = (n, achados) => {
    const fins = new Set();
    for (let i = 0; i < achados.length - 1; i++) {
        if (fins.has(i)) continue;
        if (!REGEX_ENTRE_INTERVALO.test(n.slice(achados[i].end, achados[i + 1].start))) continue;
        const duracao = minutos(achados[i + 1].horario) - minutos(achados[i].horario);
        if (duracao > DURACAO_MAX_MISSA) return { expediente: true };
        if (duracao > 0) fins.add(i + 1);
    }
    return { inicios: achados.filter((_, i) => !fins.has(i)), fins: achados.filter((_, i) => fins.has(i)) };
};

const REGEX_MISSA = /\bmissas?\b|\bcelebrac\w+/;

/**
 * Linha que mistura missa e outra atividade ("missa 19h, confissões 18h"): apaga só os trechos que não
 * são missa. Devolve null se não sobra horário de missa.
 */
const tirarOutrasAtividades = (linha, n) => {
    if (!REGEX_NAO_MISSA.test(n)) return { linha, n, tirados: [] };
    if (!REGEX_MISSA.test(n)) return null;

    const trechos = [];
    let ini = 0;
    for (const m of [...n.matchAll(/[,|]|\.\s|\se\s/g), { index: n.length, 0: "" }]) {
        trechos.push({ ini, fim: m.index });
        ini = m.index + m[0].length;
    }
    let ehMissa = true;
    for (const t of trechos) {
        const txt = n.slice(t.ini, t.fim);
        t.horas = encontrarHorarios(txt).achados.length;
        t.temDia = encontrarDias(txt, linha.slice(t.ini, t.fim)).length > 0;
        const outra = REGEX_NAO_MISSA.test(txt);
        const missa = REGEX_MISSA.test(txt);
        // Trecho sem rótulo ("confissões 16h, 17h") segue o anterior.
        if (outra && missa) ehMissa = t.horas <= 1;
        else if (outra) ehMissa = t.horas === 0 && ehMissa;
        else if (missa) ehMissa = true;
        t.fica = ehMissa || t.horas === 0;
    }
    if (!trechos.some((t) => t.fica && t.horas > 0)) return null;

    let novaLinha = linha;
    let novoN = n;
    const tirados = [];
    trechos.forEach((t, i) => {
        if (t.fica) return;
        tirados.push(linha.slice(t.ini, t.fim).trim());
        // "Sexta: confissões 18h, missa 19h": a sexta também vale para a missa.
        const outroDiaDepois = trechos.slice(i + 1).some((x) => x.fica && x.horas > 0 && x.temDia);
        const alvos = outroDiaDepois || !t.temDia
            ? [{ start: 0, end: t.fim - t.ini }]
            : encontrarHorarios(n.slice(t.ini, t.fim)).achados;
        for (const a of alvos) {
            novaLinha = mascarar(novaLinha, t.ini + a.start, t.ini + a.end);
            novoN = mascarar(novoN, t.ini + a.start, t.ini + a.end);
        }
    });
    return { linha: novaLinha, n: novoN, tirados };
};

// ───────────── Dias ─────────────

const REGEX_FRASES_DIAS = [
    { re: /\b(?:todos\s+os\s+dias|todo\s+dia(?!\s*\d)|todos\s+dias|diariamente)\b/g, dias: [0, 1, 2, 3, 4, 5, 6] },
    { re: /\b(?:dias\s+uteis|dias\s+de\s+semana|durante\s+a\s+semana)\b/g, dias: [1, 2, 3, 4, 5] },
    { re: /\b(?:fim|fins|finais)\s+de\s+semana\b/g, dias: [6, 0] },
];
const REGEX_DIA_NOME =
    /\b(domingos?|dom|segundas?|seg|tercas?|ter|quartas?|qua|quintas?|qui|sextas?|sex|sabados?|sab)\b(?:\s*-?\s*feiras?\b)?/g;
const REGEX_DIA_ORDINAL = /\b([2-7])\s*[ao]?\s*-?\s*feiras?\b|\b([2-7])[ao]\b/g;

// "1ª e 3ª sexta-feira do mês", "último domingo", "2º sábado". Vira missa de ocorrência no mês.
const SEMANA = "(?:[1-5]\\s?[ao]|primeir[ao]s?|segund[ao]s?|terceir[ao]s?|quart[ao]s?|quint[ao]s?|ultim[ao]s?)";
const REGEX_DIA_NO_MES = new RegExp(
    `\\b(${SEMANA}(?:\\s*(?:,|/|\\be\\b)\\s*${SEMANA})*)\\s+(domingos?|dom|segundas?|seg|tercas?|ter|quartas?|qua|quintas?|qui|sextas?|sex|sabados?|sab)\\b` +
        "(?:\\s*-?\\s*feiras?\\b)?(\\s*,?\\s*(?:de|do)\\s+(?:cada\\s+|todo\\s+)?mes\\b)?",
    "g"
);
// "Sexta-feira (1ª do mês)"
const REGEX_DIA_NO_MES_DEPOIS = new RegExp(
    `\\b(domingos?|dom|segundas?|seg|tercas?|ter|quartas?|qua|quintas?|qui|sextas?|sex|sabados?|sab)\\b(?:\\s*-?\\s*feiras?\\b)?\\s*[(,-]?\\s*` +
        `(${SEMANA}(?:\\s*(?:,|/|\\be\\b)\\s*${SEMANA})*)\\s+(?:de|do)\\s+(?:cada\\s+|todo\\s+)?mes\\b\\)?`,
    "g"
);
const REGEX_DIA_FIXO =
    /\btod[oa]s?\s+(?:os\s+)?dias?\s+(\d{1,2})\b|\bdias?\s+(\d{1,2})\s*,?\s+(?:de|do)\s+(?:cada|todo)\s+(?:o\s+)?mes\b/g;

const bitDaSemana = (t) => {
    if (t.startsWith("ultim")) return ULTIMA_SEMANA;
    const n = /^\d/.test(t) ? Number(t[0]) : ["primeir", "segund", "terceir", "quart", "quint"].findIndex((p) => t.startsWith(p)) + 1;
    return 1 << (n - 1);
};
// "2ª", "segunda" e "quarta" também são dias da semana; sozinhos, só contam como ordem com "do mês".
const REGEX_SEMANA_CLARA = /^(?:1|3|4|[25]\s?o|primeir|segundo|terceir|quarto|quinto|ultim)/;

const encontrarMensais = (nd) => {
    const achar = (re, iSemanas, iDia, temMes) =>
        [...nd.matchAll(re)].flatMap((m) => {
            const semanas = m[iSemanas].match(new RegExp(SEMANA, "g"));
            if (!temMes(m) && !semanas.some((t) => REGEX_SEMANA_CLARA.test(t))) return [];
            const bits = semanas.reduce((soma, t) => soma | bitDaSemana(t), 0);
            return [{ start: m.index, end: m.index + m[0].length, dias: [PREFIXO_DIA[m[iDia].slice(0, 3)]], semanas: bits }];
        });
    const depois = achar(REGEX_DIA_NO_MES_DEPOIS, 2, 1, () => true);
    const antes = achar(REGEX_DIA_NO_MES, 1, 2, (m) => !!m[3]).filter((e) => !sobrepoe(depois, e.start, e.end));
    const fixos = [...nd.matchAll(REGEX_DIA_FIXO)].map((m) => ({
        start: m.index, end: m.index + m[0].length, dias: [], diaDoMes: Number(m[1] ?? m[2]),
    }));
    return [...depois, ...antes, ...fixos];
};

const sobrepoe = (lista, ini, fim) => lista.some((e) => ini < e.end && fim > e.start);

/** Dias citados no texto (já sem os horários): [{ start, end, dias, unico }]. */
const encontrarDias = (nd, original) => {
    const eventos = encontrarMensais(nd);
    for (const { re, dias } of REGEX_FRASES_DIAS) {
        for (const m of nd.matchAll(re)) eventos.push({ start: m.index, end: m.index + m[0].length, dias, unico: false });
    }
    for (const m of nd.matchAll(REGEX_DIA_NOME)) {
        const fim = m.index + m[0].length;
        if (sobrepoe(eventos, m.index, fim)) continue;
        // "Dom Bosco", "Dom Pedro": nome de igreja, não domingo.
        if (m[1] === "dom" && /^Dom\s+[A-ZÀ-Ú]/.test(original.slice(m.index))) continue;
        eventos.push({ start: m.index, end: fim, dias: [PREFIXO_DIA[m[1].slice(0, 3)]], unico: true });
    }
    for (const m of nd.matchAll(REGEX_DIA_ORDINAL)) {
        const fim = m.index + m[0].length;
        if (sobrepoe(eventos, m.index, fim)) continue;
        eventos.push({ start: m.index, end: fim, dias: [ORDINAL_DIA[m[1] ?? m[2]]], unico: true });
    }
    return eventos.sort((a, b) => a.start - b.start);
};

const REGEX_CONECTOR_INTERVALO = /^[\s.]*(?:a|ate|ao|as|-)[\s.]*$/;
const REGEX_EXCECAO = /\b(?:exceto|menos|salvo|excecao)\b/;

// Observação logo depois do horário: "8h (infantil)". Parênteses com dia/horário não valem.
const lerObservacao = (original, normalizado, fim) => {
    const m = /^\s*\(([^)]{1,40})\)/.exec(original.slice(fim));
    if (!m) return null;
    const norm = normalizado.slice(fim + m[0].indexOf("(") + 1, fim + m[0].indexOf(")"));
    const temDiaOuHora =
        REGEX_DIA_NOME.test(norm) ||
        REGEX_DIA_ORDINAL.test(norm) ||
        /\d/.test(norm) ||
        REGEX_FRASES_DIAS.some(({ re }) => re.test(norm));
    REGEX_DIA_NOME.lastIndex = 0;
    REGEX_DIA_ORDINAL.lastIndex = 0;
    REGEX_FRASES_DIAS.forEach(({ re }) => (re.lastIndex = 0));
    return temDiaOuHora ? null : { texto: m[1].trim(), tamanho: m[0].length };
};

/** Quebra a linha em grupos { dias, exclui, horarios: [{ horario, observacao }] }. */
const temDias = (g) => g.dias.length > 0 || !!g.mensal;

const analisarLinha = (linha, avisos) => {
    const n = normalizar(linha);
    const { achados, invalidos } = encontrarHorarios(n);
    invalidos.forEach((i) => avisos.push(`Horário inválido ignorado: “${i}”.`));

    const { expediente, inicios, fins } = resolverIntervalos(n, achados);
    if (expediente) return { expediente: true, grupos: [] };
    if (fins.length > 0) avisos.push(`“${linha}”: usei só o horário de início.`);

    let nd = n;
    achados.forEach((t) => (nd = mascarar(nd, t.start, t.end)));
    const diasEv = encontrarDias(nd, linha);

    const eventos = [
        ...diasEv.map((e) => ({ ...e, tipo: "d" })),
        ...inicios.map((t) => ({ ...t, tipo: "h" })),
    ].sort((a, b) => a.start - b.start);

    const novoGrupo = () => ({ dias: [], exclui: [], horarios: [] });
    const grupos = [];
    let atual = null;
    let anterior = null;
    let excluindo = false;

    for (const ev of eventos) {
        const entre = anterior ? nd.slice(anterior.end, ev.start) : "";
        if (ev.tipo === "h") {
            if (!atual) grupos.push((atual = novoGrupo()));
            const obs = lerObservacao(linha, n, ev.end);
            let observacao = "";
            if (obs) {
                if (obs.texto.length > OBSERVACAO_MAX) {
                    avisos.push(`Observação “${obs.texto}” passa de ${OBSERVACAO_MAX} caracteres e foi ignorada.`);
                } else {
                    observacao = obs.texto;
                }
            }
            atual.horarios.push({ horario: ev.horario, observacao });
            excluindo = false;
        } else {
            const ehIntervalo =
                anterior?.tipo === "d" && anterior.unico && ev.unico && REGEX_CONECTOR_INTERVALO.test(entre);
            const dias = ehIntervalo ? intervaloDeDias(anterior.dias[0], ev.dias[0]) : ev.dias;

            if (REGEX_EXCECAO.test(entre) || (excluindo && anterior?.tipo === "d")) {
                if (!atual) grupos.push((atual = novoGrupo()));
                atual.exclui.push(...dias);
                excluindo = true;
            } else {
                // Dia depois de horário = novo grupo ("seg a sex 19h, sáb 16h").
                // Regra mensal também não se mistura com dia semanal.
                const mensal = ev.semanas || ev.diaDoMes;
                if (!atual || atual.horarios.length > 0 || atual.mensal || (mensal && temDias(atual))) grupos.push((atual = novoGrupo()));
                atual.dias.push(...dias);
                if (mensal) atual.mensal = { semanas: ev.semanas, diaDoMes: ev.diaDoMes };
            }
        }
        anterior = ev;
    }

    // "19h30 de terça a sexta": horários vieram antes dos dias.
    for (let i = 0; i < grupos.length - 1; i++) {
        const g = grupos[i];
        const prox = grupos[i + 1];
        if (!temDias(g) && g.horarios.length > 0 && prox.horarios.length === 0 && temDias(prox)) {
            g.dias = prox.dias;
            g.mensal = prox.mensal;
            g.exclui.push(...prox.exclui);
            grupos.splice(i + 1, 1);
        }
    }
    return { grupos };
};

// ───────────── Linhas com data ─────────────

const MOTIVO_NAO_MISSA = "não parece horário de missa (terço, confissão, secretaria...)";
const MOTIVO_EXPEDIENTE = "parece horário de atendimento, não de missa";
const NOME_MAX = 80;
// "24/12: 22h - Missa do Galo" · "25/12/2026 18h" · "25/12/26 — Natal, 10h e 18h"
const REGEX_LINHA_DATA = /^\s*(\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4}))?(?!\d)\s*[:\-–—]?\s*(.*)$/;

const MESES = ["janeiro", "fevereiro", "marco", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
// "25 de dezembro", "dia 1º de janeiro de 2027", "Quinta-feira, 24 de dezembro"
const REGEX_DATA_EXTENSO = new RegExp(
    `^\\s*(?:(?:domingo|segunda|terca|quarta|quinta|sexta|sabado)(?:\\s*-?\\s*feira)?\\s*[,-]?\\s*)?(?:dia\\s+)?` +
        `(\\d{1,2})\\s?[ºo°]?\\s+de\\s+(${MESES.join("|")})\\b(?:\\s+(?:de\\s+)?(\\d{4})\\b(?!\\s*h))?`
);
// Data no meio da linha: "Natal: 24/12 20h", "Quinta 24/12: 20h", "24/12 às 20h e 25/12 às 9h".
const DATA_NUMERICA = "(?<![\\d/:.h])(?:0?[1-9]|[12]\\d|3[01])/(?:0?[1-9]|1[0-2])(?:/(?:\\d{4}|\\d{2}))?(?![\\d/]|\\s*(?:h|:\\d))";
const REGEX_VARIAS_DATAS = new RegExp(DATA_NUMERICA, "g");
// "24.12 20h" e "24-12-2026 20h" (só no começo da linha e com horário depois).
const REGEX_DATA_PONTO = /^(\s*)(\d{1,2})(?:\.(\d{2})(?:\.(\d{4}|\d{2}))?|-(\d{1,2})-(\d{4}))(?=\s*[:\-–—]?\s+(?:as\s+|às\s+)?\d{1,2}\s*(?:h|:\d))/i;

/** Uma linha por data, com o texto que vinha antes da primeira virando o nome. Sem data: a própria linha. */
const separarDatas = (linha) => {
    let l = linha.replace(REGEX_DATA_PONTO, (_, esp, d, m1, a1, m2, a2) => {
        const ano = a1 ?? a2;
        return `${esp}${d}/${m1 ?? m2}${ano ? `/${ano}` : ""}`;
    });
    // "24 e 25/12: 19h" → "24/12 e 25/12: 19h"
    l = l.replace(/(^|[^\d/:.h])(\d{1,2})(\s+e\s+\d{1,2}\/(\d{1,2})(?![\d/]|\s*h))/i, "$1$2/$4$3");
    // "24 e 25 de dezembro: 19h"
    l = l.replace(
        new RegExp(`^(\\s*(?:dias?\\s+)?)(\\d{1,2})\\s+e\\s+(\\d{1,2})\\s+de\\s+(${MESES.join("|")}|março)\\b`, "i"),
        (_, _dia, d1, d2, mes) => {
            const m = MESES.indexOf(normalizar(mes)) + 1;
            return `${d1}/${m} e ${d2}/${m}`;
        }
    );

    const datas = [...l.matchAll(REGEX_VARIAS_DATAS)];
    if (datas.length === 0) return [linha];
    const antes = l.slice(0, datas[0].index);
    const temHora = (t) => encontrarHorarios(normalizar(t)).achados.length > 0;
    const partes = datas.map((m, i) => ({
        data: m[0],
        resto: l.slice(m.index + m[0].length, datas[i + 1]?.index ?? l.length).replace(/[\s,]+(?:e|ou)?\s*$/i, ""),
    }));
    // "20h dia 24/12": o horário veio antes, então vale para a data que vem depois.
    if (temHora(antes)) {
        const soHora = encontrarDias(normalizar(antes), antes).length === 0;
        if (datas.length === 1 && soHora && !temHora(partes[0].resto)) return [`${datas[0][0]} ${antes.replace(/[\s,]*\b(?:no\s+)?dia\s*$/i, "")} ${partes[0].resto}`];
        return [antes, ...partes.map((p) => `${p.data} ${p.resto}`)];
    }
    // Datas sem horário próprio usam o da seguinte.
    for (let i = partes.length - 2; i >= 0; i--) if (!temHora(partes[i].resto)) partes[i].resto = partes[i + 1].resto;
    const rotulo = antes.replace(/\bdias?\s*$/i, "").replace(/[\s:\-–—,(]+$/, "").trim();
    const semDia = REGEX_SO_DIA_SEMANA.test(normalizar(rotulo)) ? "" : rotulo;
    return partes.map((p) => `${p.data} ${p.resto}${semDia ? ` ${semDia}` : ""}`);
};

const REGEX_DIA_ANTES_DA_DATA = /^\s*dia\s+(?=\d{1,2}\/\d)/i;
// Sobra de "25/12 (sexta-feira): 10h": o dia da semana já vem da data, não é nome de missa.
const REGEX_SO_DIA_SEMANA = /^(?:domingo|segunda|terca|quarta|quinta|sexta|sabado)(?:\s*-?\s*feira)?$/;

/** Reescreve a data do começo da linha como "dd/mm[/aaaa]"; as outras linhas voltam iguais. */
const padronizarData = (linha) => {
    const m = REGEX_DATA_EXTENSO.exec(normalizar(linha));
    if (!m) return linha.replace(REGEX_DIA_ANTES_DA_DATA, "");
    const mes = MESES.indexOf(m[2]) + 1;
    return `${m[1]}/${mes}${m[3] ? `/${m[3]}` : ""} ${linha.slice(m[0].length)}`;
};

const dataIso = (ano, mes, dia) => {
    const d = new Date(Date.UTC(ano, mes - 1, dia));
    if (d.getUTCFullYear() !== ano || d.getUTCMonth() !== mes - 1 || d.getUTCDate() !== dia) return null;
    return `${ano}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
};

/** Sem o ano: a próxima ocorrência da data (hoje ou depois). */
const resolverData = (dia, mes, anoTexto) => {
    if (anoTexto) return dataIso(anoTexto.length === 2 ? 2000 + Number(anoTexto) : Number(anoTexto), mes, dia);
    const hoje = hojeIso();
    const esteAno = Number(hoje.slice(0, 4));
    const candidata = dataIso(esteAno, mes, dia);
    return candidata && candidata >= hoje ? candidata : dataIso(esteAno + 1, mes, dia);
};

/** Linha que começa com data → missas de data específica; null se a linha não começa com data. */
const analisarLinhaData = (linha, avisos) => {
    const m = REGEX_LINHA_DATA.exec(padronizarData(linha));
    if (!m) return null;
    const data = resolverData(Number(m[1]), Number(m[2]), m[3]);
    if (!data) return { erro: "data inválida" };

    const resto = m[4];
    const n = normalizar(resto);
    const { achados: todos, invalidos } = encontrarHorarios(n);
    invalidos.forEach((i) => avisos.push(`Horário inválido ignorado: “${i}”.`));
    const { expediente, inicios: achados = [], fins = [] } = resolverIntervalos(n, todos);
    if (expediente) return { erro: MOTIVO_EXPEDIENTE };
    if (REGEX_NAO_MISSA.test(n) && !REGEX_MISSA.test(n)) return { erro: MOTIVO_NAO_MISSA };
    if (fins.length > 0) avisos.push(`“${linha}”: usei só o horário de início.`);
    if (achados.length === 0) return { erro: "data sem horário" };

    // Nome = o que sobra do texto sem os horários e sem conectores soltos ("e", "-", ":").
    let nome = resto;
    [...todos].reverse().forEach((t) => (nome = nome.slice(0, t.start) + " " + nome.slice(t.end)));
    for (let i = 0; i < 3; i++) {
        nome = nome
            .replace(/\s+/g, " ")
            .replace(/^[\s\-–—:,;|()]+|[\s\-–—:,;|()]+$/g, "")
            .replace(/^(?:e|ou|as|às)(?:\s+|$)|\s+(?:e|ou|as|às)$/gi, "")
            .trim();
    }
    if (REGEX_SO_DIA_SEMANA.test(normalizar(nome))) nome = "";
    if (nome.length > NOME_MAX) {
        avisos.push(`Nome “${nome.slice(0, 20)}…” passa de ${NOME_MAX} caracteres e foi ignorado.`);
        nome = "";
    }

    return {
        missas: achados.map((t) => ({
            horario: t.horario,
            diaSemana: diaSemanaDaData(data),
            observacao: "",
            tipoRecorrencia: TIPO_RECORRENCIA.DataEspecifica,
            data,
            nome: nome || null,
            substituiMissasDoDia: false,
        })),
    };
};

// ───────────── Outros locais e continuação do dia ─────────────

const REGEX_OUTRO_LOCAL = /\b(capela|comunidade)\s+([^\d:;,()|-]+)/;
const REGEX_SEDE = /\b(?:igreja\s+)?(?:matriz|paroquia|paroquial)\b/;

/** "Capela São José: domingo 9h" → "Capela São José"; null se a linha não cita outro local. */
const encontrarOutroLocal = (linha, n) => {
    const m = REGEX_OUTRO_LOCAL.exec(n);
    if (!m) return null;
    const dia = m[2].search(REGEX_DIA_NOME);
    const inicioNome = m.index + m[0].length - m[2].length;
    const nome = linha
        .slice(inicioNome, dia >= 0 ? inicioNome + dia : m.index + m[0].length)
        .replace(/\s+(?:às|as|aos|ao|no|na|todo|toda|e)?\s*$/i, "")
        .trim();
    // "missa com a comunidade reunida" não é nome de lugar.
    if (!nome || (m[1] === "comunidade" && !/(?:^|\s)[A-ZÀ-Ú]/.test(nome))) return null;
    return `${linha.slice(m.index, m.index + m[1].length)} ${nome}`;
};

// Palavras que podem acompanhar um horário sem mudar o dia a que ele pertence.
const REGEX_PALAVRAS_NEUTRAS = /\b(?:igreja|matriz|paroquia|missas?|as|a|ate|e|ou|manha|tarde|noite)\b/g;

/** Linha só com horários ("10h", "Matriz - 19h (jovens)"): pode continuar o dia da linha anterior. */
const soTemHorarios = (n) => {
    let resto = n;
    encontrarHorarios(n).achados.forEach((t) => (resto = mascarar(resto, t.start, t.end)));
    return !/[a-z0-9]/.test(resto.replace(/\([^)]*\)/g, " ").replace(REGEX_PALAVRAS_NEUTRAS, " "));
};

// ───────────── API ─────────────

const ordenarMissas = (missas) =>
    [...missas].sort(
        (a, b) => ORDEM_SEMANA.indexOf(a.diaSemana) - ORDEM_SEMANA.indexOf(b.diaSemana) || a.horario.localeCompare(b.horario)
    );

/**
 * @param {string} texto
 * @returns {{
 *   missas: {horario: string, diaSemana: number, observacao: string}[] (semanais, depois as mensais e as de data
 *     específica; estas trazem também tipoRecorrencia, data "yyyy-MM-dd", nome e substituiMissasDoDia),
 *   ignoradas: {linha: string, motivo: string}[],
 *   avisos: string[]
 * }} `horario` no formato HHMM (como o resto do admin grava).
 */
export const parseHorariosMissa = (texto) => {
    const vistas = new Set();
    const missas = [];
    const mensais = [];
    const especiais = [];
    const ignoradas = [];
    const avisos = [];
    // Dias à espera de horários nas linhas seguintes ("Domingo:\n8h\n10h"); `usado` = já recebeu algum.
    let pendente = null;
    let secaoNaoMissa = null; // "Secretaria:" vale até linha em branco, outro local ou um título de missas
    let localDaSecao = null; // cabeçalho "Capela São José" vale até o próximo local

    const avisarOutroLocal = (local) => {
        if (local) avisos.push(`“${local}” parece ser outro local. Se não for a igreja que você está editando, apague essas linhas do texto.`);
    };

    const emitirMensal = ({ dias, exclui, mensal }, horarios, linha) => {
        const { semanas, diaDoMes } = mensal;
        if (diaDoMes && (diaDoMes < 1 || diaDoMes > 31)) return ignoradas.push({ linha, motivo: "dia do mês inválido" });
        if (semanas & (1 << 4)) return ignoradas.push({ linha, motivo: "5ª semana do mês: cadastre como “Última”, se for o caso" });
        for (const { horario, observacao } of horarios) {
            const regra = diaDoMes
                ? {
                      diaSemana: 0, // ignorado no dia fixo
                      tipoRecorrencia: TIPO_RECORRENCIA.DiaDoMes,
                      diaDoMes,
                      diasSemanaExcecao: exclui.reduce((mask, d) => mask | (1 << d), 0) || null,
                  }
                : { diaSemana: dias[0], tipoRecorrencia: TIPO_RECORRENCIA.OcorrenciaNoMes, semanasDoMes: semanas };
            const missa = { horario, observacao, ...regra };
            const chave = `m|${chaveMissa(missa)}`;
            if (vistas.has(chave)) continue;
            vistas.add(chave);
            mensais.push(missa);
        }
    };
    const emitir = (grupo, horarios, linha) => {
        const { dias, exclui } = grupo;
        if (grupo.mensal) return emitirMensal(grupo, horarios, linha);
        for (const dia of dias) {
            if (exclui.includes(dia)) continue;
            for (const { horario, observacao } of horarios) {
                const chave = `${dia}|${horario}`;
                if (vistas.has(chave)) continue;
                vistas.add(chave);
                missas.push({ horario, diaSemana: dia, observacao });
            }
        }
    };
    const fecharPendente = () => {
        if (pendente && !pendente.usado) ignoradas.push({ linha: pendente.linha, motivo: "dia sem horário" });
        pendente = null;
    };

    const linhas = String(texto ?? "")
        .split(/[\n\r;•]/)
        .flatMap((l) => (l.trim() ? separarDatas(l.trim()) : [""]))
        .map((l) => l.trim());

    for (const linha of linhas) {
        if (!linha) {
            if (secaoNaoMissa?.usada) secaoNaoMissa = null;
            continue;
        }
        const n = normalizar(linha);
        const temHorario = encontrarHorarios(n).achados.length > 0;
        const localDaLinha = encontrarOutroLocal(linha, n);
        const citaSede = REGEX_SEDE.test(n);
        if (!temHorario && (localDaLinha || citaSede)) localDaSecao = localDaLinha;
        const local = localDaLinha ?? (citaSede ? null : localDaSecao);

        if (secaoNaoMissa) {
            if (REGEX_MISSA.test(n) || (!temHorario && (localDaLinha || citaSede))) {
                secaoNaoMissa = null;
            } else {
                if (temHorario) {
                    secaoNaoMissa.usada = true;
                    ignoradas.push({ linha, motivo: `está abaixo de “${secaoNaoMissa.titulo}”` });
                }
                continue;
            }
        }

        const porData = analisarLinhaData(linha, avisos);
        if (porData) {
            fecharPendente();
            if (porData.erro) {
                ignoradas.push({ linha, motivo: porData.erro });
                continue;
            }
            avisarOutroLocal(local);
            for (const missa of porData.missas) {
                const chave = `d|${missa.data}|${missa.horario}`;
                if (vistas.has(chave)) continue;
                vistas.add(chave);
                especiais.push(missa);
            }
            continue;
        }

        if (REGEX_SEM_MISSA.test(n)) {
            fecharPendente();
            ignoradas.push({ linha, motivo: "diz que não há missa" });
            continue;
        }

        const limpa = tirarOutrasAtividades(linha, n);
        if (!limpa) {
            ignoradas.push({ linha, motivo: MOTIVO_NAO_MISSA });
            // "Secretaria:" abre outra seção; "Terço às 17h" é só uma linha no meio dos horários.
            if (!temHorario) {
                if (pendente?.usado) fecharPendente();
                if (linha.length <= 45 && !/\d/.test(linha)) secaoNaoMissa = { titulo: linha.replace(/[\s:]+$/, ""), usada: false };
            }
            continue;
        }
        limpa.tirados.forEach((t) => ignoradas.push({ linha: t, motivo: MOTIVO_NAO_MISSA }));

        const { expediente, grupos } = analisarLinha(limpa.linha, avisos);
        if (expediente) {
            ignoradas.push({ linha, motivo: MOTIVO_EXPEDIENTE });
            continue;
        }
        if (REGEX_MENSAL.test(n) && !grupos.some((g) => g.mensal)) {
            fecharPendente();
            ignoradas.push({ linha, motivo: "missa mensal que não consegui ler: cadastre em “Dia fixo do mês” ou “Dia da semana no mês”" });
            continue;
        }
        if (grupos.length === 0) {
            // Cabeçalhos sem número ("Horários de missa:") passam em silêncio.
            if (/\d/.test(linha)) ignoradas.push({ linha, motivo: "não consegui entender" });
            continue;
        }
        const feriado = /\bferiados?\b/.test(n);
        if (feriado && grupos.some(temDias)) avisos.push("Feriado não tem cadastro próprio: as missas entraram só nos dias da semana.");

        for (const g of grupos) {
            if (temDias(g) && g.horarios.length > 0) {
                avisarOutroLocal(local);
                emitir(g, g.horarios, linha);
                // "SEXTA / Matriz: 1ª sexta - 19h / Capela - 20h": a sexta continua valendo para a linha seguinte.
                const mesmoDia = g.mensal && pendente && !pendente.mensal && g.dias.some((d) => pendente.dias.includes(d));
                if (mesmoDia) {
                    pendente.usado = true;
                } else {
                    fecharPendente();
                    pendente = { ...g, linha, usado: true };
                }
            } else if (temDias(g)) {
                fecharPendente();
                pendente = { ...g, linha };
            } else if (feriado) {
                ignoradas.push({ linha, motivo: "feriado não tem cadastro próprio: use “Data específica”" });
            } else if (pendente && (!pendente.usado || localDaLinha || soTemHorarios(limpa.n))) {
                avisarOutroLocal(local);
                emitir(pendente, g.horarios, linha);
                pendente.usado = true;
            } else {
                ignoradas.push({ linha, motivo: "horário sem dia da semana" });
            }
        }
    }
    fecharPendente();

    especiais.sort((a, b) => a.data.localeCompare(b.data) || a.horario.localeCompare(b.horario));
    return { missas: [...ordenarMissas(missas), ...mensais, ...especiais], ignoradas, avisos: [...new Set(avisos)] };
};

/**
 * Junta as missas lidas do texto à lista atual.
 * - `substituir`: troca só as missas semanais (as mensais e as de data específica ficam); mantém a observação de
 *   quem continua no mesmo dia e horário.
 * - senão: acrescenta, ignorando o que já existe.
 */
export const aplicarMissasParseadas = (atuais, novas, substituir) => {
    if (!substituir) {
        const existentes = new Set(atuais.map(chaveMissa));
        return [...atuais, ...novas.filter((n) => !existentes.has(chaveMissa(n)))];
    }
    const antigasSemanais = atuais.filter(ehSemanal);
    const preservadas = atuais.filter((m) => !ehSemanal(m));
    const chavesPreservadas = new Set(preservadas.map(chaveMissa));
    const mantidas = novas
        // Mensal ou data específica já cadastrada fica como está (não duplica nem perde o nome/substituição).
        .filter((n) => ehSemanal(n) || !chavesPreservadas.has(chaveMissa(n)))
        .map((n) => {
            const antiga = antigasSemanais.find((a) => chaveMissa(a) === chaveMissa(n));
            return antiga ?? n;
        });
    return [...preservadas, ...mantidas];
};
