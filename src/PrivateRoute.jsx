/* eslint-disable react/prop-types */
import { Box } from "@mui/material";
import LoadingState from "./Components/LoadingState";
import { Navigate } from "react-router-dom";

const PrivateRoute = ({ children, isAuthenticated, loading }) => {
  if (loading) {
    return (
        <Box sx={{ p: 3 }}>
          <LoadingState tipo="cartoes" />
          <LoadingState tipo="tabela" />
        </Box>
    );
  }

  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

export default PrivateRoute;