import { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Alert, Box, Button, Chip, Paper, Snackbar, Stack, TextField, Typography } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import EditIcon from "@mui/icons-material/Edit";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import ScheduleIcon from "@mui/icons-material/Schedule";
import SendIcon from "@mui/icons-material/Send";
import Menu from "../Components/Menu";
import PageHeader from "../Components/PageHeader";
import PageContainer from "../Components/PageContainer";
import EmptyState from "../Components/EmptyState";
import LoadingState from "../Components/LoadingState";
import TotalMissasChip from "../Components/TotalMissasChip";
import EditarMissasModal from "../Igreja/Components/EditarMissasModal";
import api from "../services/apiService";
import { buscarIgrejaCompletaPorId, normalizarIgrejaParaEdicao } from "../services/igrejaHelpers";
import { gerarMensagemFila, urlDirect, urlPerfil } from "../services/mensagemFilaInstagram";

const LIMITE_DIARIO = 20;
const CHAVE_PULADOS = "filaInstagramPulados";

// Em sessionStorage porque o celular pode recarregar a aba na volta do Instagram.
const lerPulados = () => {
  try {
    return JSON.parse(sessionStorage.getItem(CHAVE_PULADOS)) || [];
  } catch {
    return [];
  }
};

const FilaInstagram = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const filtros = searchParams.toString();

  const [fila, setFila] = useState(null);
  const [pulados, setPulados] = useState(lerPulados);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [igrejaMissas, setIgrejaMissas] = useState(null);
  const [abrindoEdicao, setAbrindoEdicao] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro("");
    try {
      const res = await api.get(`/api/v1/Admin/divulgacao/instagram/fila?${filtros}`);
      setFila(res.data?.data ?? null);
    } catch {
      setErro("Não foi possível carregar a fila.");
    } finally {
      setCarregando(false);
    }
  }, [filtros]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const atual = fila?.itens.find((i) => !pulados.includes(i.perfil));
  const mensagem = atual ? gerarMensagemFila(atual) : "";

  const salvarPulados = (lista) => {
    sessionStorage.setItem(CHAVE_PULADOS, JSON.stringify(lista));
    setPulados(lista);
  };

  const copiar = () => {
    // Sem await: o link precisa abrir no mesmo clique para não ser bloqueado.
    const falhou = () => setErro("Não foi possível copiar. Selecione o texto da mensagem e copie manualmente.");
    if (!navigator.clipboard) return falhou();
    navigator.clipboard.writeText(mensagem).then(() => setAviso("Mensagem copiada"), falhou);
  };

  const registrar = async (perfilInvalido) => {
    setSalvando(true);
    setErro("");
    try {
      await api.post("/api/v1/Admin/divulgacao/instagram/registrar", {
        perfil: atual.perfil,
        igrejaIds: atual.igrejas.map((i) => i.id),
        perfilInvalido,
      });
      const itens = fila.itens.filter((i) => i.perfil !== atual.perfil);
      setFila({
        itens,
        totalPerfis: fila.totalPerfis - 1,
        enviadosHoje: fila.enviadosHoje + (perfilInvalido ? 0 : 1),
      });
      if (itens.length === 0 && fila.totalPerfis > 1) await carregar();
    } catch {
      setErro("Não foi possível registrar. O perfil continua na fila; tente de novo.");
    } finally {
      setSalvando(false);
    }
  };

  // Ao voltar da edição, a fila recarrega no mesmo perfil (filtros na URL, pulados em sessionStorage).
  const editarIgreja = async (id) => {
    setAbrindoEdicao(true);
    setErro("");
    try {
      const igreja = await buscarIgrejaCompletaPorId(id);
      navigate("/igrejaEditar", { state: { row: normalizarIgrejaParaEdicao(igreja) } });
    } catch {
      setErro("Não foi possível abrir a edição da igreja.");
      setAbrindoEdicao(false);
    }
  };

  const limiteAtingido = (fila?.enviadosHoje ?? 0) >= LIMITE_DIARIO;

  return (
    <Menu>
      <PageContainer>
        <PageHeader title="Contatos pelo Instagram" subtitle="Um perfil por vez: copie, cole no direct e confirme o envio" />
        <Stack spacing={2} sx={{ maxWidth: 720 }}>
          <Box display="flex" flexWrap="wrap" gap={1} alignItems="center">
            <Button size="small" startIcon={<ArrowBackIcon />} onClick={() => navigate("/email-evento")}>
              Divulgação
            </Button>
            {fila && (
              <>
                <Chip
                  size="small"
                  color={limiteAtingido ? "warning" : "default"}
                  label={`${fila.enviadosHoje} de ${LIMITE_DIARIO} hoje`}
                />
                <Chip size="small" variant="outlined" label={`${fila.totalPerfis} na fila`} />
              </>
            )}
          </Box>

          {limiteAtingido && (
            <Alert severity="warning">
              Você chegou ao limite recomendado de hoje. Continuar amanhã reduz o risco de bloqueio da conta.
            </Alert>
          )}
          {erro && (
            <Alert
              severity="error"
              action={!fila && <Button color="inherit" size="small" onClick={carregar}>Tentar de novo</Button>}
            >
              {erro}
            </Alert>
          )}

          {carregando && (
            <Paper sx={{ p: 2, borderRadius: 2 }}><LoadingState tipo="formulario" /></Paper>
          )}

          {!carregando && fila && !atual && (
            <Paper sx={{ p: 2, borderRadius: 2 }}>
              <EmptyState title={pulados.length ? "Só restam perfis pulados." : "Nenhum perfil para contatar."} />
              {pulados.length > 0 && (
                <Box textAlign="center">
                  <Button onClick={() => salvarPulados([])}>Rever pulados</Button>
                </Box>
              )}
            </Paper>
          )}

          {!carregando && atual && (
            <Paper sx={{ p: 2, borderRadius: 2 }}>
              <Stack spacing={2}>
                {/* Botões antes do que muda de altura, para ficarem sempre no mesmo lugar. */}
                <Typography variant="h6" noWrap title={`@${atual.perfil}`}>@{atual.perfil}</Typography>

                <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                  <Button
                    variant="contained"
                    startIcon={<SendIcon />}
                    component="a"
                    href={urlDirect(atual.perfil)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={copiar}
                  >
                    Copiar e abrir direct
                  </Button>
                  <Button variant="outlined" startIcon={<ContentCopyIcon />} onClick={copiar}>
                    Copiar
                  </Button>
                  <Button
                    variant="outlined"
                    startIcon={<OpenInNewIcon />}
                    component="a"
                    href={urlPerfil(atual.perfil)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Abrir perfil
                  </Button>
                </Stack>

                <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                  <Button variant="contained" color="success" disabled={salvando} onClick={() => registrar(false)}>
                    Enviado, próxima
                  </Button>
                  <Button disabled={salvando} onClick={() => salvarPulados([...pulados, atual.perfil])}>
                    Pular
                  </Button>
                  <Button color="error" disabled={salvando} onClick={() => registrar(true)}>
                    Perfil inválido
                  </Button>
                </Stack>

                <Stack spacing={1}>
                  {atual.igrejas.map((i) => (
                    <Box key={i.id} display="flex" flexWrap="wrap" alignItems="center" columnGap={1}>
                      <Typography variant="body2" color="text.secondary" sx={{ flex: "1 1 240px" }}>
                        {[i.nome, i.cidade, i.uf?.toUpperCase()].filter(Boolean).join(" · ")}
                      </Typography>
                      <TotalMissasChip total={i.totalMissas} />
                      <Button size="small" startIcon={<ScheduleIcon />} onClick={() => setIgrejaMissas(i)}>
                        Alterar missas
                      </Button>
                      <Button size="small" startIcon={<EditIcon />} disabled={abrindoEdicao} onClick={() => editarIgreja(i.id)}>
                        Editar igreja
                      </Button>
                    </Box>
                  ))}
                </Stack>

                <TextField
                  label="Mensagem"
                  value={mensagem}
                  multiline
                  fullWidth
                  maxRows={14}
                  slotProps={{ input: { readOnly: true } }}
                />
              </Stack>
            </Paper>
          )}
        </Stack>
        {igrejaMissas && (
          <EditarMissasModal
            igreja={igrejaMissas}
            onClose={() => setIgrejaMissas(null)}
            onSalvo={(totalMissas) => {
              setFila((f) => ({
                ...f,
                itens: f.itens.map((item) => ({
                  ...item,
                  igrejas: item.igrejas.map((i) => (i.id === igrejaMissas.id ? { ...i, totalMissas } : i)),
                })),
              }));
              setIgrejaMissas(null);
              setAviso("Missas salvas");
            }}
          />
        )}
        <Snackbar open={!!aviso} autoHideDuration={2000} onClose={() => setAviso("")} message={aviso} />
      </PageContainer>
    </Menu>
  );
};

export default FilaInstagram;
