/* eslint-disable react/prop-types */
import {
  Box, Card, Skeleton, Stack, Table, TableBody, TableCell, TableHead, TableRow, useMediaQuery, useTheme,
} from '@mui/material';
import Grid from '@mui/material/Grid2';

// Lido por leitores de tela, sem aparecer na página.
const visuallyHidden = { position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' };

// Larguras alternadas para as linhas não parecerem um bloco só.
const LARGURAS = ['85%', '60%', '72%', '48%', '66%'];
const largura = (i) => LARGURAS[i % LARGURAS.length];
const repetir = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));

/** Linhas de tabela em skeleton, para usar dentro de um <TableBody> com o cabeçalho real. */
export function SkeletonLinhas({ linhas = 6, colunas = 4 }) {
  return repetir(linhas, (l) => (
    <TableRow key={l}>
      {repetir(colunas, (c) => (
        <TableCell key={c}><Skeleton width={largura(l + c)} /></TableCell>
      ))}
    </TableRow>
  ));
}

const Lista = ({ linhas = 4 }) => (
  <Stack spacing={1.5}>
    {repetir(linhas, (i) => (
      <Box key={i}>
        <Skeleton width={largura(i)} />
        <Skeleton width="35%" sx={{ fontSize: '0.75rem' }} />
      </Box>
    ))}
  </Stack>
);

const Tabela = ({ linhas = 6, colunas = 4 }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  // No celular as listas viram cartões.
  if (isMobile) return <Lista linhas={linhas} />;
  return (
    <Table size="small">
      <TableHead>
        <TableRow>
          {repetir(colunas, (c) => <TableCell key={c}><Skeleton width="50%" /></TableCell>)}
        </TableRow>
      </TableHead>
      <TableBody><SkeletonLinhas linhas={linhas} colunas={colunas} /></TableBody>
    </Table>
  );
};

const Cartoes = ({ linhas = 4 }) => (
  <Grid container spacing={2}>
    {repetir(linhas, (i) => (
      <Grid size={{ xs: 12, sm: 6, md: 'grow' }} key={i}>
        <Card variant="outlined" sx={{ p: 2 }}>
          <Skeleton width="60%" />
          <Skeleton width={72} sx={{ fontSize: '2rem' }} />
        </Card>
      </Grid>
    ))}
  </Grid>
);

const Formulario = ({ linhas = 4 }) => (
  <Stack spacing={2}>
    {repetir(linhas, (i) => <Skeleton key={i} variant="rounded" height={40} />)}
    <Skeleton variant="rounded" width={140} height={36} />
  </Stack>
);

const Texto = ({ linhas = 4 }) => (
  <Box>{repetir(linhas, (i) => <Skeleton key={i} width={largura(i)} />)}</Box>
);

const FORMATOS = { tabela: Tabela, lista: Lista, cartoes: Cartoes, formulario: Formulario, texto: Texto };

/**
 * Carregamento padrão do admin: skeleton no formato do conteúdo que vai aparecer.
 * tipo: "tabela" | "lista" | "cartoes" | "formulario" | "texto"; linhas = quantidade de itens.
 * Spinner (CircularProgress) fica só dentro de botões e campos, para ação em andamento.
 * Em <DataTable> e <KpiCard>/<ChartCard>, use a prop `loading`.
 */
export default function LoadingState({ tipo = 'lista', linhas, colunas, label = 'Carregando...', sx }) {
  const Formato = FORMATOS[tipo];
  return (
    <Box role="status" sx={{ position: 'relative', width: '100%', py: 1, ...sx }}>
      <Box component="span" sx={visuallyHidden}>{label}</Box>
      <Box aria-hidden>
        <Formato linhas={linhas} colunas={colunas} />
      </Box>
    </Box>
  );
}
