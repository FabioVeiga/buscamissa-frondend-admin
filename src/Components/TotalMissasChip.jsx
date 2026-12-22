/* eslint-disable react/prop-types */
import { Chip } from "@mui/material";

/** Total de missas cadastradas; não mostra nada se a API ainda não informa o total. */
const TotalMissasChip = ({ total }) => {
  if (total == null) return null;
  return (
    <Chip
      size="small"
      variant="outlined"
      color={total === 0 ? "warning" : "default"}
      label={total === 0 ? "Sem missas" : `${total} ${total === 1 ? "missa" : "missas"}`}
    />
  );
};

export default TotalMissasChip;
