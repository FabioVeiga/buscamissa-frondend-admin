import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from "./Context/AuthContext";
import LoginPage from './LoginPage';
import Home from './Home';
import Igreja from './Igreja/Igreja';
import Usuario from './Usuario';
import IgrejaNovo from './Igreja/IgrejaNovo';
import IgrejaEdita from './Igreja/IgrejaEdita';
import SolicitacoesPage from './Solicitacoes';
import Contribuidores from './Contribuidores';
import Consentimentos from './Consentimentos';
import EmailEventoPage from './EmailEvento/EmailEvento';
import FilaInstagramPage from './EmailEvento/FilaInstagram';
import Indicadores from './Indicadores/Indicadores';
import Aprovacoes from './Aprovacoes/Aprovacoes';
import ReportarProblemaPage from './ReportarProblema/ReportarProblema';
import MesclarMetricas from './Igreja/MesclarMetricas';
import FeatureTogglesPage from './FeatureToggles';
import DiocesesPage from './Dioceses';
import SolicitacoesVinculoCapelaPage from './SolicitacoesVinculoCapela';
import CandidatosTipoIgrejaPage from './CandidatosTipoIgreja';
import RevisaoCoordenadasPage from './RevisaoCoordenadas';
import ResponsaveisPage from './Responsaveis';
import NotificacoesPage from './Notificacoes';
import CampanhasPage from './Campanhas';
import PrivateRoute from './PrivateRoute'


const App = () => {
    const { isAuthenticated, loading } = useAuth();

    return (
        <Routes>
            <Route path="/" element={<LoginPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route
                path="/home"
                element={
                    <PrivateRoute isAuthenticated={isAuthenticated} loading={loading}>
                        <Home />
                    </PrivateRoute>
                }
            />
            <Route
                path="/igreja"
                element={
                    <PrivateRoute isAuthenticated={isAuthenticated} loading={loading}>
                        <Igreja />
                    </PrivateRoute>
                }
            />
            <Route
                path="/usuario"
                element={
                    <PrivateRoute isAuthenticated={isAuthenticated} loading={loading}>
                        <Usuario />
                    </PrivateRoute>
                }
            />
            <Route
                path="/igrejaNovo"
                element={
                    <PrivateRoute isAuthenticated={isAuthenticated} loading={loading}>
                        <IgrejaNovo />
                    </PrivateRoute>
                }
            />
            <Route
                path="/igrejaEditar"
                element={
                    <PrivateRoute isAuthenticated={isAuthenticated} loading={loading}>
                        <IgrejaEdita />
                    </PrivateRoute>
                }
            />
            <Route
                path="/solicitacoes"
                element={
                    <PrivateRoute isAuthenticated={isAuthenticated} loading={loading}>
                        <SolicitacoesPage />
                    </PrivateRoute>
                }
            />
            <Route
                path="/contribuidores"
                element={
                    <PrivateRoute isAuthenticated={isAuthenticated} loading={loading}>
                        <Contribuidores />
                    </PrivateRoute>
                }
            />
            <Route
                path="/consentimentos"
                element={
                    <PrivateRoute isAuthenticated={isAuthenticated} loading={loading}>
                        <Consentimentos />
                    </PrivateRoute>
                }
            />
            <Route
                path="/email-evento"
                element={
                    <PrivateRoute isAuthenticated={isAuthenticated} loading={loading}>
                        <EmailEventoPage />
                    </PrivateRoute>
                }
            />
            <Route
                path="/divulgacao/fila-instagram"
                element={
                    <PrivateRoute isAuthenticated={isAuthenticated} loading={loading}>
                        <FilaInstagramPage />
                    </PrivateRoute>
                }
            />
            <Route
                path="/anuncios/desempenho"
                element={<Navigate to="/indicadores?aba=anuncios" replace />}
            />
            <Route
                path="/indicadores"
                element={
                    <PrivateRoute isAuthenticated={isAuthenticated} loading={loading}>
                        <Indicadores />
                    </PrivateRoute>
                }
            />
            <Route
                path="/aprovacoes"
                element={
                    <PrivateRoute isAuthenticated={isAuthenticated} loading={loading}>
                        <Aprovacoes />
                    </PrivateRoute>
                }
            />
            <Route
                path="/reportar-problema"
                element={
                    <PrivateRoute isAuthenticated={isAuthenticated} loading={loading}>
                        <ReportarProblemaPage />
                    </PrivateRoute>
                }
            />
            <Route
                path="/mesclar-metricas"
                element={
                    <PrivateRoute isAuthenticated={isAuthenticated} loading={loading}>
                        <MesclarMetricas />
                    </PrivateRoute>
                }
            />
            <Route
                path="/feature-toggles"
                element={
                    <PrivateRoute isAuthenticated={isAuthenticated} loading={loading}>
                        <FeatureTogglesPage />
                    </PrivateRoute>
                }
            />
            <Route
                path="/responsaveis"
                element={
                    <PrivateRoute isAuthenticated={isAuthenticated} loading={loading}>
                        <ResponsaveisPage />
                    </PrivateRoute>
                }
            />
            <Route
                path="/campanhas"
                element={
                    <PrivateRoute isAuthenticated={isAuthenticated} loading={loading}>
                        <CampanhasPage />
                    </PrivateRoute>
                }
            />
            <Route
                path="/notificacoes"
                element={
                    <PrivateRoute isAuthenticated={isAuthenticated} loading={loading}>
                        <NotificacoesPage />
                    </PrivateRoute>
                }
            />
            <Route
                path="/dioceses"
                element={
                    <PrivateRoute isAuthenticated={isAuthenticated} loading={loading}>
                        <DiocesesPage />
                    </PrivateRoute>
                }
            />
            <Route
                path="/solicitacoes-vinculo-capela"
                element={
                    <PrivateRoute isAuthenticated={isAuthenticated} loading={loading}>
                        <SolicitacoesVinculoCapelaPage />
                    </PrivateRoute>
                }
            />
            <Route
                path="/candidatos-tipo-igreja"
                element={
                    <PrivateRoute isAuthenticated={isAuthenticated} loading={loading}>
                        <CandidatosTipoIgrejaPage />
                    </PrivateRoute>
                }
            />
            <Route
                path="/revisao-coordenadas"
                element={
                    <PrivateRoute isAuthenticated={isAuthenticated} loading={loading}>
                        <RevisaoCoordenadasPage />
                    </PrivateRoute>
                }
            />
        </Routes>
    );
};

export default App;
