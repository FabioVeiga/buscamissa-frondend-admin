/* eslint-disable react/prop-types */
import { Button, Chip, CircularProgress, Paper, Stack, Tooltip, Typography } from '@mui/material';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import RefreshIcon from '@mui/icons-material/Refresh';
import SeletorPeriodo from '../SeletorPeriodo';

/**
 * Filtro de período: intervalo em um calendário só, atalhos e ações (pesquisar, limpar, atualizar).
 * presets: [{ key, label, onSelect }]; activeKey destaca o atalho equivalente ao filtro atual.
 */
export default function PeriodFilter({
  dataInicial,
  dataFinal,
  onChangePeriodo,
  presets = [],
  activeKey,
  onSearch,
  onClear,
  onRefresh,
  loading = false,
  sticky = false,
}) {
  return (
    <Paper
      sx={{
        p: 2,
        ...(sticky && { position: 'sticky', top: 8, zIndex: 1 }),
      }}
    >
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ xs: 'stretch', md: 'center' }}>
        <Stack direction="row" alignItems="center" spacing={0.75} sx={{ color: 'primary.main', flexShrink: 0 }}>
          <AccessTimeIcon fontSize="small" />
          <Typography variant="subtitle2" fontWeight={700}>Período</Typography>
        </Stack>

        <SeletorPeriodo inicio={dataInicial} fim={dataFinal} onChange={onChangePeriodo} />

        <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
          {presets.map((p) => (
            <Chip
              key={p.key}
              label={p.label}
              size="small"
              clickable
              color={activeKey === p.key ? 'primary' : 'default'}
              variant={activeKey === p.key ? 'filled' : 'outlined'}
              onClick={p.onSelect}
            />
          ))}
        </Stack>

        <Stack direction="row" spacing={1} sx={{ ml: { md: 'auto' }, flexShrink: 0 }}>
          <Button variant="contained" size="small" startIcon={<SearchIcon />} onClick={onSearch}>
            Pesquisar
          </Button>
          <Tooltip title="Limpar período (ver todo o histórico)">
            <Button variant="outlined" size="small" aria-label="Limpar período" onClick={onClear} sx={{ minWidth: 0, px: 1.25 }}>
              <ClearIcon fontSize="small" />
            </Button>
          </Tooltip>
          <Tooltip title="Atualizar dados do período atual">
            <span>
              <Button variant="outlined" size="small" aria-label="Atualizar dados" onClick={onRefresh} disabled={loading} sx={{ minWidth: 0, px: 1.25 }}>
                {loading ? <CircularProgress size={16} /> : <RefreshIcon fontSize="small" />}
              </Button>
            </span>
          </Tooltip>
        </Stack>
      </Stack>
    </Paper>
  );
}
