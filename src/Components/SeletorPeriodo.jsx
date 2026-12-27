/* eslint-disable react/prop-types */
import { useState } from 'react';
import { Box, Button, InputAdornment, Popover, Stack, TextField, Typography, useMediaQuery, useTheme } from '@mui/material';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import { DayPicker } from 'react-day-picker';
import { ptBR } from 'react-day-picker/locale/pt-BR';
import 'react-day-picker/style.css';

// "yyyy-MM-dd" <-> Date sempre no calendário local (toISOString viraria o dia por causa do fuso).
const paraData = (iso) => {
  if (!iso) return undefined;
  const [ano, mes, dia] = iso.split('-').map(Number);
  return new Date(ano, mes - 1, dia);
};
const paraIso = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const formatar = (iso) => iso.split('-').reverse().join('/');

const descrever = (inicio, fim, vazio) => {
  if (!inicio && !fim) return vazio;
  if (!fim) return `Desde ${formatar(inicio)}`;
  if (!inicio) return `Até ${formatar(fim)}`;
  return inicio === fim ? formatar(inicio) : `${formatar(inicio)} – ${formatar(fim)}`;
};

/**
 * Intervalo de datas em um campo só: o primeiro clique marca o início e o segundo, o fim (em qualquer ordem).
 * Dois cliques no mesmo dia escolhem um dia só; fechar antes do segundo clique mantém o período anterior.
 * campo: visual de campo de formulário, com o rótulo na borda; limpavel: oferece "Limpar datas" (onChange('', '')).
 * inicio/fim em "yyyy-MM-dd" ou vazio; onChange(inicio, fim) só é chamado com o intervalo completo.
 */
export default function SeletorPeriodo({ inicio, fim, onChange, label = 'Período', vazio = 'Todo o histórico', campo = false, limpavel = false, sx }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [ancora, setAncora] = useState(null);
  const [primeira, setPrimeira] = useState(null);
  const [sobre, setSobre] = useState(null);

  const fechar = () => {
    setAncora(null);
    setPrimeira(null);
    setSobre(null);
  };

  const ordenar = (a, b) => (a <= b ? { from: a, to: b } : { from: b, to: a });

  const escolher = (_, dia) => {
    if (!primeira) {
      setPrimeira(dia);
      setSobre(dia);
      return;
    }
    const { from, to } = ordenar(primeira, dia);
    onChange(paraIso(from), paraIso(to));
    fechar();
  };

  const selecionado = primeira
    ? ordenar(primeira, sobre || primeira)
    : { from: paraData(inicio || fim), to: paraData(fim || inicio) };

  const texto = descrever(inicio, fim, vazio);
  const abrir = (e) => setAncora(e.currentTarget);

  return (
    <>
      {campo ? (
        <TextField
          fullWidth
          label={label}
          value={texto}
          onClick={abrir}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            e.preventDefault();
            abrir(e);
          }}
          slotProps={{
            inputLabel: { shrink: true },
            input: {
              readOnly: true,
              startAdornment: <InputAdornment position="start"><CalendarMonthIcon fontSize="small" /></InputAdornment>,
            },
            htmlInput: { 'aria-haspopup': 'dialog', 'aria-expanded': !!ancora },
          }}
          sx={{ '& .MuiInputBase-root, & input': { cursor: 'pointer' }, '& input': { textOverflow: 'ellipsis' }, ...sx }}
        />
      ) : (
        <Button
          variant="outlined"
          color="inherit"
          startIcon={<CalendarMonthIcon fontSize="small" />}
          onClick={abrir}
          aria-haspopup="dialog"
          aria-expanded={!!ancora}
          aria-label={`${label}: ${texto}`}
          sx={{ borderColor: 'divider', bgcolor: 'action.hover', whiteSpace: 'nowrap', fontWeight: 500, ...sx }}
        >
          {texto}
        </Button>
      )}
      <Popover
        open={!!ancora}
        anchorEl={ancora}
        onClose={fechar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{ paper: { role: 'dialog', 'aria-label': label, sx: { mt: 1 } } }}
      >
        <Box
          sx={{
            p: 2,
            '& .rdp-root': {
              '--rdp-accent-color': theme.palette.primary.main,
              '--rdp-accent-background-color': `${theme.palette.primary.main}33`,
              '--rdp-day-width': '40px',
              '--rdp-day-height': '40px',
              '--rdp-day_button-width': '38px',
              '--rdp-day_button-height': '38px',
            },
            '& .rdp-month_caption': { textTransform: 'capitalize', fontSize: '1rem' },
            '& .rdp-selected': { fontSize: 'inherit', fontWeight: 600 },
            '& .rdp-day_button:hover': { bgcolor: 'action.hover' },
          }}
        >
          <DayPicker
            mode="range"
            locale={ptBR}
            numberOfMonths={isMobile ? 1 : 2}
            defaultMonth={paraData(inicio || fim)}
            selected={selecionado}
            onSelect={escolher}
            onDayMouseEnter={(dia) => primeira && setSobre(dia)}
            onDayFocus={(dia) => primeira && setSobre(dia)}
          />
          <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1} sx={{ mt: 1, minHeight: 32 }}>
            <Typography variant="body2" color="text.secondary" aria-live="polite">
              {primeira
                ? `Início em ${formatar(paraIso(primeira))}. Agora clique na data final.`
                : 'Clique na data inicial.'}
            </Typography>
            {limpavel && !primeira && (inicio || fim) && (
              <Button size="small" onClick={() => { onChange('', ''); fechar(); }}>Limpar datas</Button>
            )}
          </Stack>
        </Box>
      </Popover>
    </>
  );
}
