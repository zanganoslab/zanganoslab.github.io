/* ==========================================================
   Zánganos Lab — lógica del sitio
   (No hace falta tocar este archivo para cambiar contenido:
   edite js/datos.js)
   ========================================================== */

const $ = (sel) => document.querySelector(sel);
const esc = (s = "") => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Nombres científicos en cursiva (la abreviatura "L." y "sp." quedan en redonda, como indica la norma)
const ESPECIES = /\b(Apis mellifera|A\. mellifera|Varroa destructor|V\. destructor|Nosema|Varroa|Apis)\b/g;
// tr() traduce al idioma elegido (js/i18n.js); si no hay traducción, deja el español
const cursiva = (s = "") => esc(tr(s)).replace(ESPECIES, "<i>$1</i>");
const iniciales = (nombre) => nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();

/* ---------- Menú móvil ---------- */
const toggle = $(".nav-toggle");
const menu = $("#menu");
toggle.addEventListener("click", () => {
  const abierto = menu.classList.toggle("abierto");
  toggle.setAttribute("aria-expanded", abierto);
});
menu.addEventListener("click", (e) => {
  if (e.target.tagName === "A") {
    menu.classList.remove("abierto");
    toggle.setAttribute("aria-expanded", "false");
  }
});

/* ---------- Cifras del hero ---------- */
const anios = PUBLICACIONES.map((p) => p.anio);
$("#stats").innerHTML = [
  [PUBLICACIONES.length, "publicaciones científicas"],
  [EQUIPO.length, "integrantes del equipo"],
  [COLABORADORES.length, "colaboradores externos"],
  [`${Math.min(...anios)}`, "primera ACZ reportada en Argentina"]
].map(([n, t]) => `<div class="stat reveal"><b>${n}</b><span>${tr(t)}</span></div>`).join("");

/* ---------- Vista previa del mapa de ACZ (datos en js/acz.js) ---------- */
if (typeof ACZ !== "undefined" && $("#mapa-home-cifras")) {
  const confirmadasACZ = ACZ.filter((a) => a.estado === "confirmada").length;
  const paisesACZ = new Set(ACZ.map((a) => a.pais)).size;
  $("#mapa-home-cifras").innerHTML = [
    [confirmadasACZ, "ACZ confirmadas"],
    [paisesACZ, "países y territorios"],
    [`${Math.round((confirmadasACZ / ACZ.length) * 100)} %`, "confirmadas por revisita"]
  ].map(([n, t]) => `<div><b>${n}</b><span>${tr(t)}</span></div>`).join("");

  // La biblioteca del mapa (Leaflet) se descarga recién cuando la sección está por verse
  const cargarMini = () => {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css";
    document.head.appendChild(css);
    const js = document.createElement("script");
    js.src = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js";
    js.onload = () => {
      const mini = L.map("mapa-mini", {
        zoomControl: false, attributionControl: false, dragging: false, scrollWheelZoom: false,
        doubleClickZoom: false, boxZoom: false, keyboard: false, touchZoom: false, tap: false
      });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19 }).addTo(mini);
      mini.fitBounds(L.latLngBounds(ACZ.map((a) => [a.lat, a.lng])).pad(0.12));
      ACZ.forEach((a) => L.circleMarker([a.lat, a.lng], {
        radius: 7, weight: 2, color: "#fff", fillOpacity: 1,
        fillColor: a.precision === "aproximada" ? "#a8a8a7" : a.estado === "confirmada" ? "#f6c401" : "#301811"
      }).addTo(mini));
    };
    document.body.appendChild(js);
  };
  const obsMini = new IntersectionObserver((ent) => {
    if (ent.some((e) => e.isIntersecting)) { obsMini.disconnect(); cargarMini(); }
  }, { rootMargin: "300px" });
  obsMini.observe($("#mapa-mini"));
}

/* ---------- Colmena sensorizada: adelanto (datos en js/colmena-api.js) ---------- */
if (typeof ColmenaAPI !== "undefined" && $("#envivo-home")) {
  const MOSTRAR = ["temperatura_crias", "temperatura_interior_colmena", "humedad_interior_colmena"];
  ColmenaAPI.ultimas((r) => {
    if (!r.ok) { if (!$("#home-valores").children.length) $("#home-estado").textContent = tr("Datos no disponibles"); return; }
    const { generado, estado, mapa } = r.datos;
    $("#home-estado").textContent = tr(ColmenaAPI.ESTADOS[estado] || estado);
    $("#home-punto").className = "punto-estado " + estado;
    const tiempos = Object.values(mapa).map((m) => +m.fecha);
    $("#home-ultimo").textContent = tiempos.length ? "· " + tr("último dato {t}", { t: ColmenaAPI.hace((generado - Math.max(...tiempos)) / 1000) }) : "";
    $("#home-valores").innerHTML = MOSTRAR.filter((k) => mapa[k] && !mapa[k].sinLectura).map((k) =>
      `<div><span>${esc(tr(ColmenaAPI.VARIABLES[k].nombre))}</span><b>${ColmenaAPI.numero(mapa[k].value)} ${esc(mapa[k].unit)}</b></div>`).join("");
  });
}

/* ---------- Líneas de investigación ---------- */
$("#lineas").innerHTML = LINEAS.map((l) => `
  <article class="card reveal">
    <div class="icono" aria-hidden="true">${l.icono}</div>
    <h3>${cursiva(l.titulo)}</h3>
    <p>${cursiva(l.texto)}</p>
  </article>`).join("");

/* ---------- Servicios ---------- */
$("#servicios-lista").innerHTML = SERVICIOS.map((s) => `
  <article class="servicio reveal">
    <div class="servicio-cabecera">
      <div class="icono" aria-hidden="true">${s.icono}</div>
      <h3>${cursiva(s.titulo)}</h3>
    </div>
    <p>${cursiva(s.texto)}</p>
    ${s.incluye && s.incluye.length ? `<p class="servicio-sub">${tr("El servicio incluye")}</p>
      <ul>${s.incluye.map((i) => `<li>${cursiva(i)}</li>`).join("")}</ul>` : ""}
    ${s.destinatarios ? `<p class="servicio-para"><b>${tr("Dirigido a:")}</b> ${cursiva(s.destinatarios)}</p>` : ""}
    <div class="servicio-acciones">
      <a class="btn" href="mailto:zanganoslab@gmail.com?subject=${encodeURIComponent(tr("Consulta: ") + tr(s.titulo))}">${tr("Solicitar información")}</a>
      <a class="btn btn-ghost" href="https://forms.gle/fyNdcRGHBRVpUUo99" target="_blank" rel="noopener">${tr("Completar formulario")}</a>
    </div>
  </article>`).join("");

/* ---------- Informes técnicos ---------- */
const informesOrdenados = [...INFORMES].sort((a, b) => b.anio - a.anio);
$("#informes-lista").innerHTML = informesOrdenados.map((r, k) => `
  <article class="informe reveal">
    <button class="informe-portada" data-informe="${k}" aria-label="${tr("Ver vista previa del informe")}">
      <img src="${esc(r.paginas[0])}" alt="${tr("Portada del informe")}" loading="lazy">
      <span>${tr("Vista previa")}</span>
    </button>
    <div class="informe-info">
      <span class="informe-meta">${r.anio} · ${cursiva(r.solicitante)}</span>
      <b>${cursiva(r.titulo)}</b>
      <span class="informe-resumen">${cursiva(r.resumen)}</span>
      <div class="informe-acciones">
        <button class="btn btn-ghost btn-small" data-informe="${k}">${tr("Ver {n} de {t} páginas", { n: r.paginas.length, t: r.totalPaginas })}</button>
      </div>
    </div>
  </article>`).join("");

/* Visor de la vista previa (páginas ampliadas) */
const visor = $("#visor");
const visorImg = visor.querySelector("img");
let paginas = [], actual = 0;
const mostrarPagina = (i) => {
  actual = (i + paginas.length) % paginas.length;
  visorImg.src = paginas[actual];
  visorImg.alt = tr("Vista previa, página {n} de {t}", { n: actual + 1, t: paginas.length });
  visor.querySelector(".visor-contador").textContent = tr("Vista previa · página {n} de {t}", { n: actual + 1, t: paginas.length });
};
const cerrarVisor = () => { visor.hidden = true; document.body.style.overflow = ""; };
$("#informes-lista").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-informe]");
  if (!b) return;
  paginas = informesOrdenados[Number(b.dataset.informe)].paginas;
  visor.querySelectorAll(".visor-nav").forEach((n) => (n.hidden = paginas.length < 2));
  mostrarPagina(0);
  visor.hidden = false;
  document.body.style.overflow = "hidden";
  visor.querySelector(".visor-cerrar").focus();
});
visor.querySelector(".visor-cerrar").addEventListener("click", cerrarVisor);
visor.querySelector(".visor-ant").addEventListener("click", () => mostrarPagina(actual - 1));
visor.querySelector(".visor-sig").addEventListener("click", () => mostrarPagina(actual + 1));
visor.addEventListener("click", (e) => { if (e.target === visor) cerrarVisor(); });
document.addEventListener("keydown", (e) => {
  if (visor.hidden) return;
  if (e.key === "Escape") cerrarVisor();
  if (e.key === "ArrowLeft") mostrarPagina(actual - 1);
  if (e.key === "ArrowRight") mostrarPagina(actual + 1);
});

/* ---------- Equipo ---------- */
function tarjetaPersona(p) {
  const avatar = p.foto
    ? `<img class="avatar" src="${esc(p.foto)}" alt="${esc(tr("Foto de {nombre}", { nombre: p.nombre }))}" loading="lazy">`
    : `<div class="avatar" aria-hidden="true">${iniciales(p.nombre)}</div>`;
  const links = [
    p.email && `<a href="mailto:${esc(p.email)}">✉ ${esc(p.email)}</a>`,
    p.researchgate && `<a href="${esc(p.researchgate)}" target="_blank" rel="noopener">ResearchGate ↗</a>`
  ].filter(Boolean).join("");
  return `
    <article class="persona reveal">
      ${avatar}
      <div>
        <h4>${esc(p.nombre)}</h4>
        <p class="rol">${cursiva(p.rol)}</p>
        <p>${cursiva(p.texto)}</p>
        <div class="links">${links}</div>
      </div>
    </article>`;
}
$("#equipo-principal").innerHTML = EQUIPO.filter((p) => p.grupo === "principal").map(tarjetaPersona).join("");
$("#equipo-activos").innerHTML = EQUIPO.filter((p) => p.grupo === "activos").map(tarjetaPersona).join("");
const itemColaborador = (c) => c.perfil
  ? `<li class="reveal"><a href="${esc(c.perfil)}" target="_blank" rel="noopener"><b>${esc(c.nombre)} ↗</b><span>${cursiva(c.inst)}</span></a></li>`
  : `<li class="reveal"><b>${esc(c.nombre)}</b><span>${cursiva(c.inst)}</span></li>`;
$("#colaboradores").innerHTML = COLABORADORES.map(itemColaborador).join("");
$("#instituciones").innerHTML = INSTITUCIONES.map(itemColaborador).join("");
$("#productores").innerHTML = PRODUCTORES.map(itemColaborador).join("");

/* ---------- Publicaciones (búsqueda + filtro por año) ---------- */
let anioActivo = "todos";
const aniosUnicos = [...new Set(anios)].sort((a, b) => b - a);
const chips = $("#pub-anios");
chips.innerHTML = ["todos", ...aniosUnicos].map((a) =>
  `<button class="chip" data-anio="${a}" aria-pressed="${a === "todos"}">${a === "todos" ? tr("Todos") : a}</button>`).join("");
chips.addEventListener("click", (e) => {
  const b = e.target.closest(".chip");
  if (!b) return;
  anioActivo = b.dataset.anio;
  chips.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", c === b));
  renderPubs();
});
$("#pub-buscar").addEventListener("input", renderPubs);

function renderPubs() {
  const q = $("#pub-buscar").value.trim().toLowerCase();
  const lista = PUBLICACIONES
    .filter((p) => anioActivo === "todos" || String(p.anio) === anioActivo)
    .filter((p) => !q || `${p.titulo} ${p.autores} ${p.revista}`.toLowerCase().includes(q))
    .sort((a, b) => b.anio - a.anio);

  $("#pub-lista").innerHTML = lista.map((p) => `
    <li class="pub">
      <div class="pub-anio">${p.anio}</div>
      <div>
        <h3>${cursiva(p.titulo)}</h3>
        <p class="autores">${esc(p.autores)}</p>
        <p class="revista">${esc(p.revista)}</p>
        ${p.resumen ? `<details><summary>${tr("Ver resumen")}</summary><p>${cursiva(p.resumen)}</p></details>` : ""}
        ${p.doi || p.nota ? `<div class="acciones">${p.doi ? `<a href="https://doi.org/${esc(p.doi)}" target="_blank" rel="noopener">${tr("Leer el artículo ↗")}</a>` : ""}${p.nota ? `<a href="${esc(p.nota)}" target="_blank" rel="noopener">${tr("Nota de divulgación del IER ↗")}</a>` : ""}${p.doi ? `<span>DOI: ${esc(p.doi)}</span>` : ""}</div>` : ""}
      </div>
    </li>`).join("");
  $("#pub-vacio").hidden = lista.length > 0;
}
renderPubs();

/* ---------- Noticias ---------- */
// fechaLarga() está en js/i18n.js (usa el idioma elegido)
$("#noticias-lista").innerHTML = [...NOTICIAS].sort((a, b) => b.fecha.localeCompare(a.fecha)).map((n) => `
  <a class="nota reveal" href="noticia.html?id=${encodeURIComponent(n.id)}">
    ${n.fotos && n.fotos.length
      ? `<img class="nota-portada" src="${esc(n.fotos[0])}" alt="" loading="lazy">`
      : `<div class="franja"></div>`}
    <div class="nota-body">
      <time datetime="${esc(n.fecha)}">${fechaLarga(n.fecha)}</time>
      <h3>${cursiva(n.titulo)}</h3>
      <p>${cursiva(n.resumen)}</p>
      <span class="nota-mas">${tr("Leer nota")}${n.fotos && n.fotos.length > 1 ? " · " + tr("{n} fotos", { n: n.fotos.length }) : ""} →</span>
    </div>
  </a>`).join("");

/* ---------- Multimedia ---------- */
const ETIQUETA_MEDIO = { video: tr("Video"), audio: tr("Audio"), facebook: tr("Video") + " · Facebook", youtube: tr("Video") + " · YouTube" };
const idYouTube = (url) => (url.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/) || [])[1];

function reproductor(m) {
  if (m.tipo === "video") {
    return `<video controls preload="none" playsinline poster="${esc(m.portada || "")}">
      <source src="${esc(m.archivo)}" type="video/mp4">
      ${tr("Su navegador no puede reproducir este video.")} <a href="${esc(m.archivo)}">${tr("Descárguelo aquí")}</a>.
    </video>`;
  }
  if (m.tipo === "audio") {
    return `<audio controls preload="none" src="${esc(m.archivo)}">
      ${tr("Su navegador no puede reproducir este audio.")} <a href="${esc(m.archivo)}">${tr("Descárguelo aquí")}</a>.
    </audio>`;
  }
  if (m.tipo === "facebook") {
    const src = "https://www.facebook.com/plugins/video.php?show_text=false&width=380&href=" + encodeURIComponent(m.enlace);
    return `<div class="marco-vertical"><iframe src="${src}" title="${esc(tr(m.titulo))}" loading="lazy" allow="encrypted-media; picture-in-picture; web-share" allowfullscreen></iframe></div>`;
  }
  if (m.tipo === "youtube" && idYouTube(m.enlace)) {
    return `<div class="marco-horizontal"><iframe src="https://www.youtube-nocookie.com/embed/${idYouTube(m.enlace)}" title="${esc(tr(m.titulo))}" loading="lazy" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`;
  }
  return "";
}

function tarjetaMedio(m) {
  const meta = [ETIQUETA_MEDIO[m.tipo], tr(m.medio), m.fecha, m.duracion].filter(Boolean).map(esc).join(" · ");
  return `
    <article class="medio medio-${esc(m.tipo)}${m.destacado ? " medio-destacado" : ""} reveal">
      <div class="medio-reproductor">${reproductor(m)}</div>
      <div class="medio-info">
        <span class="medio-meta">${meta}</span>
        <h3>${cursiva(m.titulo)}</h3>
        ${m.descripcion ? `<p>${cursiva(m.descripcion)}</p>` : ""}
        ${m.enlace ? `<a href="${esc(m.enlace)}" target="_blank" rel="noopener">${tr("Ver en {red} ↗", { red: m.tipo === "youtube" ? "YouTube" : "Facebook" })}</a>` : ""}
      </div>
    </article>`;
}
$("#multimedia-destacado").innerHTML = MULTIMEDIA.filter((m) => m.destacado).map(tarjetaMedio).join("");
$("#multimedia-lista").innerHTML = MULTIMEDIA.filter((m) => !m.destacado).map(tarjetaMedio).join("");

/* ---------- Pie, idioma de los enlaces y resaltado del menú ---------- */
enlacesConIdioma();
$("#anio").textContent = new Date().getFullYear();

const enlaces = [...menu.querySelectorAll("a[href^='#']")];
const secciones = enlaces.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
const obsMenu = new IntersectionObserver((entradas) => {
  entradas.forEach((en) => {
    if (en.isIntersecting) {
      enlaces.forEach((a) => a.classList.toggle("activo", a.getAttribute("href") === `#${en.target.id}`));
    }
  });
}, { rootMargin: "-45% 0px -50% 0px" });
secciones.forEach((s) => obsMenu.observe(s));

/* ---------- Aparición suave al hacer scroll ---------- */
const obsReveal = new IntersectionObserver((entradas) => {
  entradas.forEach((en) => {
    if (en.isIntersecting) {
      en.target.classList.add("visible");
      obsReveal.unobserve(en.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach((el) => obsReveal.observe(el));
