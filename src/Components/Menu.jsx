import { useState, useEffect } from "react";
import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  ListItemIcon,
  IconButton,
  Box,
  AppBar,
  Toolbar,
  Typography,
  Badge,
  Tooltip,
  Breadcrumbs,
  Link as MuiLink,
  useTheme,
  useMediaQuery,
} from "@mui/material";
import { useAuth } from "../Context/AuthContext";
import { useNavegacaoProtegida } from "../Context/UnsavedChangesContext";
import { useColorMode } from "../Context/ColorModeContext";
import SearchIcon from "@mui/icons-material/Search";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import LightModeIcon from "@mui/icons-material/LightMode";
import SessaoCountdown from "./SessaoCountdown";
import { useLocation } from "react-router-dom";
import api from "../services/apiService";
import logoBM from "../assets/logoBM.svg";
import LogoutIcon from "@mui/icons-material/Logout";
import MenuIcon from "@mui/icons-material/Menu";
import CloseIcon from "@mui/icons-material/Close";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import MenuOpenIcon from "@mui/icons-material/MenuOpen";
import { SIDEBAR } from "../theme";
import { navSections } from "./navItems.jsx";
import GlobalSearch from "./GlobalSearch";

const DRAWER_WIDTH = 260;
const DRAWER_WIDTH_COLLAPSED = 72;
const TOP_BAR_HEIGHT = 56;
const TOP_BAR_HEIGHT_SM = 64;

const pageTitles = {
  "/home": "Dashboard",
  "/usuario": "Usuários",
  "/igreja": "Igrejas",
  "/aprovacoes": "Aprovações Pendentes",
  "/reportar-problema": "Problemas Reportados",
  "/mesclar-metricas": "Mesclar Métricas",
  "/solicitacoes": "Solicitações",
  "/contribuidores": "Contribuidores",
  "/consentimentos": "Consentimentos de cookies",
  "/igrejaNovo": "Nova Igreja",
  "/igrejaEditar": "Editar Igreja",
  "/email-evento": "Divulgação das Igrejas",
  "/divulgacao/fila-instagram": "Contatos pelo Instagram",
  "/indicadores": "Indicadores",
  "/feature-toggles": "Feature Toggles",
  "/dioceses": "Arquidioceses e Dioceses",
  "/notificacoes": "Notificações",
  "/responsaveis": "Responsáveis Verificados",
  "/solicitacoes-vinculo-capela": "Vínculos de Capela",
  "/candidatos-tipo-igreja": "Candidatas a Reclassificação",
  "/revisao-coordenadas": "Revisão de Coordenadas",
};

const Menu = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopOpen, setDesktopOpen] = useState(true);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const navigate = useNavegacaoProtegida();
  const location = useLocation();
  const { logout } = useAuth();
  const { mode, toggleColorMode } = useColorMode();
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const drawerWidth = isMobile ? DRAWER_WIDTH : desktopOpen ? DRAWER_WIDTH : DRAWER_WIDTH_COLLAPSED;
  const pageTitle = pageTitles[location.pathname] || "Busca Missa Admin";

  // Trilha: [{ label, path? }] — a seção do menu, a página e, em Nova/Editar igreja, "Igrejas" como link.
  const trilha = (() => {
    const caminho = location.pathname;
    const secao = navSections.find((sec) => sec.items.some((i) => i.path === caminho));
    if (secao) return [{ label: secao.title }, { label: pageTitle }];
    if (caminho === "/igrejaNovo" || caminho === "/igrejaEditar") {
      return [{ label: "Operação" }, { label: "Igrejas", path: "/igreja" }, { label: pageTitle }];
    }
    return [{ label: pageTitle }];
  })();

  const [pendingCounts, setPendingCounts] = useState({
    aprovacoes: 0,
    problemas: 0,
    solicitacoes: 0,
    responsaveis: 0,
    vinculos: 0,
  });

  useEffect(() => {
    const paginacaoUnica = { "Paginacao.PageIndex": 1, "Paginacao.PageSize": 1 };

    api
      .get("/api/v1/Aprovacao/pendentes", { params: paginacaoUnica })
      .then((response) => {
        const data = response.data?.data || response.data;
        setPendingCounts((prev) => ({ ...prev, aprovacoes: data?.totalItems ?? 0 }));
      })
      .catch(() => {});

    api
      .get("/api/v1/Admin/igreja/reportar-problema", {
        params: { Resolvido: false, ...paginacaoUnica },
      })
      .then((response) => {
        const data = response.data?.data || response.data;
        setPendingCounts((prev) => ({ ...prev, problemas: data?.totalItems ?? 0 }));
      })
      .catch(() => {});

    api
      .get("/api/v1/admin/responsaveis/pendentes")
      .then((response) => {
        const total = Array.isArray(response.data?.data) ? response.data.data.length : 0;
        setPendingCounts((prev) => ({ ...prev, responsaveis: total }));
      })
      .catch(() => {});

    api
      .get("/api/v1/admin/solicitacoes-vinculo-capela/pendentes")
      .then((response) => {
        const total = Array.isArray(response.data?.data) ? response.data.data.length : 0;
        setPendingCounts((prev) => ({ ...prev, vinculos: total }));
      })
      .catch(() => {});

    api
      .get("/api/v1/Admin/solicitacao", { params: { resolvida: false } })
      .then((response) => {
        const total = Array.isArray(response.data?.data) ? response.data.data.length : 0;
        setPendingCounts((prev) => ({ ...prev, solicitacoes: total }));
      })
      .catch(() => {});
  }, []);

  const handleNavigate = (path) => {
    navigate(path);
    if (isMobile) setMobileOpen(false);
  };

  const handleLogout = () => {
    logout();
    if (isMobile) setMobileOpen(false);
  };

  const drawerPaperSx = {
    width: drawerWidth,
    boxSizing: "border-box",
    top: 0,
    left: 0,
    backgroundColor: SIDEBAR.bg,
    color: SIDEBAR.text,
    borderRight: "none",
    boxShadow: "4px 0 24px rgba(0,0,0,0.12)",
  };

  const drawerContent = (
    <>
      <Box
        sx={{
          height: TOP_BAR_HEIGHT,
          px: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: isMobile || desktopOpen ? "space-between" : "center",
        }}
      >
        {(!isMobile && desktopOpen) && (
          <img src={logoBM} alt="Busca Missa" style={{ height: 32, width: "auto" }} />
        )}
        {!isMobile && (
          <IconButton
            onClick={() => setDesktopOpen(!desktopOpen)}
            size="small"
            sx={{ color: SIDEBAR.textMuted, "&:hover": { color: "#fff", bgcolor: SIDEBAR.bgHover } }}
            aria-label={desktopOpen ? "Recolher menu" : "Expandir menu"}
          >
            {desktopOpen ? <ChevronLeftIcon /> : <MenuOpenIcon />}
          </IconButton>
        )}
      </Box>
      <Box sx={{ px: 1.5, pb: 1, overflowY: "auto" }}>
        {navSections.map((section, sectionIndex) => {
          const showLabels = desktopOpen || isMobile;
          return (
            <Box key={section.title} sx={{ mt: sectionIndex === 0 ? 0 : 1.5 }}>
              {showLabels ? (
                <Typography
                  variant="overline"
                  sx={{ display: "block", px: 1.5, pb: 0.5, color: SIDEBAR.textMuted, fontWeight: 600, letterSpacing: "0.08em", lineHeight: 2 }}
                >
                  {section.title}
                </Typography>
              ) : (
                sectionIndex > 0 && <Box sx={{ mx: 1, mb: 1, borderTop: "1px solid rgba(255,255,255,0.08)" }} />
              )}
              <List disablePadding>
                {section.items.map(({ path, label, icon: Icon, badgeKey }) => {
                  const selected =
                    location.pathname === path || (path === "/igreja" && location.pathname.startsWith("/igreja"));
                  const badgeCount = badgeKey ? pendingCounts[badgeKey] : 0;
                  return (
                    <ListItem key={path} disablePadding sx={{ mb: 0.25 }}>
                      <Tooltip title={showLabels ? "" : label} placement="right">
                        <ListItemButton
                          onClick={() => handleNavigate(path)}
                          selected={selected}
                          sx={{
                            borderRadius: 2,
                            py: 1,
                            px: 1.5,
                            color: SIDEBAR.text,
                            transition: "background-color .15s ease, color .15s ease",
                            "& .MuiListItemIcon-root": { color: "inherit" },
                            ...(selected && {
                              backgroundColor: SIDEBAR.bgActive,
                              color: "#fff",
                              boxShadow: `inset 3px 0 0 ${SIDEBAR.borderActive}`,
                              "& .MuiListItemIcon-root": { color: "#fff" },
                            }),
                            "&:hover": { backgroundColor: selected ? SIDEBAR.bgActive : SIDEBAR.bgHover },
                            "&.Mui-selected": { "&:hover": { backgroundColor: SIDEBAR.bgActive } },
                          }}
                        >
                          <ListItemIcon sx={{ minWidth: showLabels ? 40 : 36 }}>
                            <Badge badgeContent={badgeCount} color="error" max={99} invisible={!badgeCount}>
                              <Icon sx={{ fontSize: 21 }} />
                            </Badge>
                          </ListItemIcon>
                          {showLabels && (
                            <ListItemText primary={label} primaryTypographyProps={{ fontWeight: 500, fontSize: "0.9rem" }} />
                          )}
                        </ListItemButton>
                      </Tooltip>
                    </ListItem>
                  );
                })}
              </List>
            </Box>
          );
        })}
      </Box>
      <Box sx={{ flex: 1 }} />
      {(desktopOpen || isMobile) && (
        <Box sx={{ px: 2, pt: 1 }}>
          <SessaoCountdown />
        </Box>
      )}
      <List sx={{ px: 1.5, py: 1, borderTop: "1px solid rgba(255,255,255,0.08)" }}>
        <ListItem disablePadding sx={{ mb: 0.25 }}>
          <Tooltip title={desktopOpen || isMobile ? "" : mode === "dark" ? "Tema claro" : "Tema escuro"} placement="right">
            <ListItemButton
              onClick={toggleColorMode}
              sx={{
                borderRadius: 2,
                py: 1.25,
                px: 1.5,
                color: SIDEBAR.text,
                "&:hover": { backgroundColor: SIDEBAR.bgHover },
              }}
            >
              <ListItemIcon sx={{ minWidth: desktopOpen || isMobile ? 40 : 36, color: "inherit" }}>
                {mode === "dark" ? <LightModeIcon sx={{ fontSize: 22 }} /> : <DarkModeIcon sx={{ fontSize: 22 }} />}
              </ListItemIcon>
              {(desktopOpen || isMobile) && (
                <ListItemText
                  primary={mode === "dark" ? "Tema claro" : "Tema escuro"}
                  primaryTypographyProps={{ fontWeight: 500, fontSize: "0.9375rem" }}
                />
              )}
            </ListItemButton>
          </Tooltip>
        </ListItem>
        <ListItem disablePadding>
          <ListItemButton
            onClick={handleLogout}
            sx={{
              borderRadius: 2,
              py: 1.25,
              px: 1.5,
              color: "rgba(255,255,255,0.85)",
              "&:hover": { backgroundColor: "rgba(239, 68, 68, 0.2)", color: "#fca5a5" },
            }}
          >
            <ListItemIcon sx={{ minWidth: desktopOpen || isMobile ? 40 : 36 }}>
              <LogoutIcon sx={{ fontSize: 22 }} />
            </ListItemIcon>
            {(desktopOpen || isMobile) && (
              <ListItemText primary="Sair" primaryTypographyProps={{ fontWeight: 500, fontSize: "0.9375rem" }} />
            )}
          </ListItemButton>
        </ListItem>
      </List>
    </>
  );

  return (
    <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: "background.default" }}>
      <AppBar
        position="fixed"
        sx={{
          display: { xs: "block", md: "none" },
          zIndex: (t) => t.zIndex.drawer + 1,
          backgroundColor: SIDEBAR.bg,
        }}
      >
        <Toolbar sx={{ justifyContent: "space-between", minHeight: { xs: TOP_BAR_HEIGHT, sm: TOP_BAR_HEIGHT_SM }, px: { xs: 1, sm: 2 } }}>
          <IconButton
            color="inherit"
            edge="start"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Fechar menu" : "Abrir menu"}
            sx={{ minWidth: 48, minHeight: 48, mr: 1 }}
          >
            {mobileOpen ? <CloseIcon /> : <MenuIcon />}
          </IconButton>
          <img src={logoBM} alt="Busca Missa" style={{ height: 28, width: "auto" }} />
          <IconButton color="inherit" edge="end" onClick={() => setSearchOpen(true)} aria-label="Abrir busca global" sx={{ minWidth: 48, minHeight: 48 }}>
            <SearchIcon />
          </IconButton>
        </Toolbar>
      </AppBar>

      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        ModalProps={{
          keepMounted: true,
          disableScrollLock: false,
        }}
        sx={{
          display: { xs: "block", md: "none" },
          "& .MuiDrawer-paper": {
            ...drawerPaperSx,
            width: "min(260px, 85vw)",
            boxSizing: "border-box",
            top: 0,
            left: 0,
            zIndex: (t) => t.zIndex.drawer,
          },
        }}
      >
        <Box sx={{ display: "flex", flexDirection: "column", height: "100%", overflow: "auto" }}>
          {drawerContent}
        </Box>
      </Drawer>

      <Drawer
        variant="persistent"
        open={true}
        sx={{
          display: { xs: "none", md: "block" },
          width: drawerWidth,
          flexShrink: 0,
          "& .MuiDrawer-paper": {
            ...drawerPaperSx,
            position: "fixed",
            height: "100vh",
            transition: theme.transitions.create("width", {
              easing: theme.transitions.easing.sharp,
              duration: theme.transitions.duration.enteringScreen,
            }),
            overflowX: "hidden",
          },
        }}
      >
        <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>{drawerContent}</Box>
      </Drawer>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          minWidth: 0,
          width: { xs: "100%", md: `calc(100% - ${drawerWidth}px)` },
          height: "100vh",
          display: "flex",
          flexDirection: "column",
          pt: { xs: `${TOP_BAR_HEIGHT}px`, sm: `${TOP_BAR_HEIGHT_SM}px`, md: 0 },
        }}
      >
        <Box
          sx={{
            height: TOP_BAR_HEIGHT,
            flexShrink: 0,
            display: { xs: "none", md: "flex" },
            alignItems: "center",
            px: 3,
            bgcolor: "background.paper",
            borderBottom: "1px solid",
            borderColor: "divider",
            boxShadow: "0 1px 2px rgba(15,23,42,0.03)",
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            {trilha.length > 1 && (
              <Breadcrumbs
                separator={<NavigateNextIcon sx={{ fontSize: 14 }} />}
                aria-label="Trilha de navegação"
                sx={{ "& .MuiBreadcrumbs-li": { fontSize: "0.75rem", lineHeight: 1.3 } }}
              >
                {trilha.slice(0, -1).map((t) =>
                  t.path ? (
                    <MuiLink
                      key={t.label}
                      component="button"
                      type="button"
                      underline="hover"
                      color="text.secondary"
                      onClick={() => navigate(t.path)}
                      sx={{ fontSize: "inherit" }}
                    >
                      {t.label}
                    </MuiLink>
                  ) : (
                    <Typography key={t.label} variant="caption" color="text.secondary">
                      {t.label}
                    </Typography>
                  )
                )}
              </Breadcrumbs>
            )}
            <Typography variant="subtitle1" fontWeight={600} color="text.primary" noWrap sx={{ lineHeight: 1.35 }}>
              {pageTitle}
            </Typography>
          </Box>
          <Box sx={{ flex: 1 }} />
          <Box
            component="button"
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Abrir busca global"
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              width: 280,
              px: 1.5,
              py: 0.75,
              border: "1px solid",
              borderColor: "divider",
              borderRadius: 2,
              bgcolor: "background.default",
              color: "text.secondary",
              font: "inherit",
              fontSize: "0.875rem",
              cursor: "pointer",
              "&:hover": { borderColor: "text.disabled" },
            }}
          >
            <SearchIcon fontSize="small" />
            <Box component="span" sx={{ flex: 1, textAlign: "left" }}>Buscar…</Box>
            <Box component="kbd" sx={{ fontSize: "0.7rem", px: 0.75, py: 0.125, border: "1px solid", borderColor: "divider", borderRadius: 1, fontFamily: "inherit" }}>
              {navigator.platform?.toLowerCase().includes("mac") ? "⌘K" : "Ctrl K"}
            </Box>
          </Box>
        </Box>
        <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
        <Box
          sx={{
            flex: 1,
            minWidth: 0,
            minHeight: 0,
            p: { xs: 1.5, md: 3 },
            overflow: "auto",
            WebkitOverflowScrolling: "touch",
          }}
        >
          {children}
        </Box>
      </Box>
    </Box>
  );
}

export default Menu;
