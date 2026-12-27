/* eslint-disable react/prop-types */
import { useEffect, useState } from "react";
import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import LoadingState from "../../Components/LoadingState";
import api from "../../services/apiService";
import { buscarIgrejaCompletaPorId, normalizarIgrejaParaEdicao } from "../../services/igrejaHelpers";
import { formatarErroApi, removerMissasDuplicadas } from "../../utils";
import MissaForm from "./MissaForm";

// Edita só as missas de uma igreja, sem sair da tela atual.
// Monte apenas quando for abrir: os dados são buscados ao montar.
const EditarMissasModal = ({ igreja, onClose, onSalvo }) => {
  const telaCheia = useMediaQuery(useTheme().breakpoints.down("sm"));
  const [missas, setMissas] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ativo = true;
    buscarIgrejaCompletaPorId(igreja.id)
      .then((res) => ativo && setMissas(normalizarIgrejaParaEdicao(res).missas))
      .catch(() => ativo && setErro("Não foi possível carregar as missas. Feche e tente de novo."));
    return () => {
      ativo = false;
    };
  }, [igreja.id]);

  const alterarMissas = (atualizacao) => {
    setErro("");
    setMissas(atualizacao);
  };

  const salvar = async () => {
    setSalvando(true);
    setErro("");
    try {
      // O backend mantém nome, endereço, contato etc. quando o campo não vem no payload.
      const lista = removerMissasDuplicadas(missas);
      await api.put("/api/v1/Admin/igreja/atualizar", { id: igreja.id, missas: lista });
      onSalvo(lista.length);
    } catch (e) {
      const erros = e?.response?.data?.errors;
      setErro((erros && formatarErroApi(erros)) || "Não foi possível salvar as missas.");
      setSalvando(false);
    }
  };

  // Clique fora não fecha, para não perder o que já foi alterado.
  const fechar = (_, motivo) => {
    if (motivo !== "backdropClick" && !salvando) onClose();
  };

  return (
    <Dialog open onClose={fechar} maxWidth="md" fullWidth fullScreen={telaCheia}>
      <DialogTitle>{igreja.nome}</DialogTitle>
      <DialogContent>
        {missas && <MissaForm missas={missas} setMissas={alterarMissas} onError={setErro} />}
        {!missas && !erro && <LoadingState tipo="formulario" />}
      </DialogContent>
      {erro && <Alert severity="error" sx={{ mx: 3, mt: 1 }}>{erro}</Alert>}
      {missas?.length === 0 && (
        <Alert severity="warning" sx={{ mx: 3, mt: 1 }}>A igreja ficará sem nenhuma missa cadastrada.</Alert>
      )}
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} disabled={salvando}>Cancelar</Button>
        <Button variant="contained" onClick={salvar} disabled={!missas || salvando}>
          {salvando ? <CircularProgress size={20} /> : "Salvar missas"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default EditarMissasModal;
