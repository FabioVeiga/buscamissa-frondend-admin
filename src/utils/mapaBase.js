import L from "leaflet";

/**
 * Camadas de fundo dos mapas do admin (Esri, sem chave): o tile.openstreetmap.org bloqueia
 * o admin e a CARTO exige chave. O satélite ajuda a achar o telhado da igreja.
 */
export function adicionarCamadasBase(mapa) {
  const esri = "https://server.arcgisonline.com/ArcGIS/rest/services";
  const ruas = L.tileLayer(`${esri}/World_Street_Map/MapServer/tile/{z}/{y}/{x}`, {
    maxZoom: 19,
    attribution: "Tiles © Esri",
  }).addTo(mapa);
  const satelite = L.tileLayer(`${esri}/World_Imagery/MapServer/tile/{z}/{y}/{x}`, {
    maxZoom: 19,
    attribution: "Tiles © Esri — Maxar, Earthstar Geographics",
  });
  L.control.layers({ Ruas: ruas, "Satélite": satelite }, null, { position: "topright" }).addTo(mapa);
}

/**
 * Cria o mapa sem prender a rolagem da página: a roda do mouse só dá zoom com Ctrl (⌘ no Mac), que também
 * é como o navegador entrega a pinça do trackpad. No celular, um dedo rola a página e dois movem o mapa.
 */
export function criarMapa(elemento) {
  const mapa = L.map(elemento, { dragging: !L.Browser.mobile });
  elemento.style.isolation = "isolate"; // as camadas do mapa não passam por cima do cabeçalho fixo

  const dica = L.DomUtil.create("div", "", elemento);
  dica.setAttribute("aria-hidden", "true");
  dica.style.cssText =
    "position:absolute;inset:0;z-index:1100;display:flex;align-items:center;justify-content:center;padding:16px;" +
    "text-align:center;background:rgba(0,0,0,.45);color:#fff;font-size:18px;pointer-events:none;opacity:0;transition:opacity .2s";
  const tecla = /Mac/.test(navigator.platform) ? "⌘" : "Ctrl";
  let timer;
  const esconder = () => { dica.style.opacity = "0"; };
  const mostrar = (texto) => {
    dica.textContent = texto;
    dica.style.opacity = "1";
    clearTimeout(timer);
    timer = setTimeout(esconder, 1000);
  };

  // Na captura, para o Leaflet nem receber a rolagem comum (ele cancelaria a da página).
  const aoRolar = (e) => {
    if (e.ctrlKey || e.metaKey) { esconder(); return; }
    e.stopPropagation();
    mostrar(`Use ${tecla} + rolagem para dar zoom no mapa`);
  };
  const aoTocar = (e) => {
    const noMarcador = e.target.closest?.(".leaflet-marker-icon");
    if (e.touches.length === 1 && !noMarcador) mostrar("Use dois dedos para mover o mapa");
    else esconder();
  };
  elemento.addEventListener("wheel", aoRolar, { capture: true, passive: true });
  if (L.Browser.mobile) elemento.addEventListener("touchmove", aoTocar, { capture: true, passive: true });
  mapa.on("unload", () => {
    clearTimeout(timer);
    elemento.removeEventListener("wheel", aoRolar, { capture: true });
    elemento.removeEventListener("touchmove", aoTocar, { capture: true });
    dica.remove();
  });
  return mapa;
}

/** Marcador vermelho arrastável usado para o ponto a gravar. */
export const iconeMarcador = () =>
  L.divIcon({
    className: "",
    html: '<div style="width:18px;height:18px;border-radius:50%;background:#c62828;border:3px solid #fff;box-shadow:0 0 4px #000"></div>',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
