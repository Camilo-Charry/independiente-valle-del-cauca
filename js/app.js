document.addEventListener("DOMContentLoaded", () => {
    const menuBtn = document.getElementById("menuToggle");
    const navLinks = document.getElementById("navLinks");
    if (menuBtn && navLinks) {
        menuBtn.addEventListener("click", () => navLinks.classList.toggle("open"));
    }

    cargarTodo();
});

let partidosGlobal = [];
let noticiasGlobal = [];
let jugadoresGlobal = [];
let filtroPosicionActual = "ALL";

const MAX_EQUIPOS_TABLA = 16;

async function cargarTodo() {
    if (supabaseClient) {
        try {
            const [resNoticias, resPartidos, resTabla, resPrendas, resJugadores] = await Promise.all([
                supabaseClient.from("noticias").select("*").order("fecha", { ascending: false }),
                supabaseClient.from("partidos").select("*").order("fecha_hora", { ascending: false }),
                supabaseClient.from("tabla_posiciones").select("*").order("posicion", { ascending: true }).limit(MAX_EQUIPOS_TABLA),
                supabaseClient.from("prendas").select("*").eq("disponible", true).order("id", { ascending: false }),
                supabaseClient.from("jugadores").select("*").order("dorsal", { ascending: true })
            ]);

            noticiasGlobal = resNoticias.data?.length ? resNoticias.data : DEMO_DATA.noticias;
            partidosGlobal = resPartidos.data?.length ? resPartidos.data : DEMO_DATA.partidos;
            const tablaData = resTabla.data?.length ? resTabla.data : DEMO_DATA.tabla;
            const prendasData = resPrendas.data?.length ? resPrendas.data : DEMO_DATA.prendas;
            jugadoresGlobal = resJugadores.data?.length ? resJugadores.data : (DEMO_DATA.jugadores || []);

            renderPartidos(partidosGlobal);
            renderTabla(tablaData);
            renderPlantilla(jugadoresGlobal, filtroPosicionActual);
            renderNoticias(noticiasGlobal);
            renderPrendas(prendasData);
            return;
        } catch (err) {
            console.error("Error cargando desde Supabase, usando datos locales:", err);
        }
    }

    noticiasGlobal = DEMO_DATA.noticias;
    partidosGlobal = DEMO_DATA.partidos;
    jugadoresGlobal = DEMO_DATA.jugadores || [];
    renderPartidos(partidosGlobal);
    renderTabla(DEMO_DATA.tabla);
    renderPlantilla(jugadoresGlobal, filtroPosicionActual);
    renderNoticias(noticiasGlobal);
    renderPrendas(DEMO_DATA.prendas);
}

function renderPartidos(partidos) {
    const listaEl = document.getElementById("listaPartidos");
    if (!listaEl) return;

    listaEl.innerHTML = partidos.map((p, idx) => {
        const fecha = new Date(p.fecha_hora).toLocaleDateString("es-CO", {
            day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
        });
        const localNombre = p.condicion === "Local" ? "Independiente VC" : p.rival;
        const visitaNombre = p.condicion === "Local" ? p.rival : "Independiente VC";
        const marcador = p.estado === "programado"
            ? "VS"
            : (p.condicion === "Local" ? `${p.goles_ivc} - ${p.goles_rival}` : `${p.goles_rival} - ${p.goles_ivc}`);

        return `
            <div class="match-card-item ${idx === 0 ? "active" : ""}" onclick="seleccionarPartido(${p.id}, this)">
                <div class="match-meta">
                    <span>${p.competicion}</span>
                    <span class="match-status status-${p.estado}">${p.estado.replace("_", " ")}</span>
                </div>
                <div class="match-teams">
                    <span>${localNombre}</span>
                    <span class="match-score">${marcador}</span>
                    <span>${visitaNombre}</span>
                </div>
                <div class="match-meta" style="margin-top: 0.75rem; margin-bottom: 0;">
                    <span>📍 ${p.estadio}</span>
                    <span>🗓️ ${fecha}</span>
                </div>
            </div>
        `;
    }).join("");

    if (partidos.length > 0) {
        renderAlineacion(partidos[0]);
    }
}

function seleccionarPartido(id, elemento) {
    document.querySelectorAll(".match-card-item").forEach(el => el.classList.remove("active"));
    if (elemento) elemento.classList.add("active");
    const partido = partidosGlobal.find(p => p.id === id);
    if (partido) renderAlineacion(partido);
}

function renderAlineacion(partido) {
    const tituloEl = document.getElementById("alineacionTitulo");
    const pitchEl = document.getElementById("canchaAlineacion");
    const subsEl = document.getElementById("listaSuplentes");
    if (!pitchEl) return;

    tituloEl.textContent = `XI Inicial vs ${partido.rival} (${partido.formacion || "4-3-3"})`;

    const titulares = Array.isArray(partido.titulares) ? partido.titulares : [];
    const del = titulares.filter(j => j.pos === "DEL");
    const med = titulares.filter(j => j.pos === "MED");
    const def = titulares.filter(j => j.pos === "DEF");
    const por = titulares.filter(j => j.pos === "POR");

    const crearFila = (jugadores) => `
        <div class="pitch-row">
            ${jugadores.map(j => `
                <div class="player-node">
                    <div class="player-jersey">${j.dorsal}</div>
                    <span class="player-name">${j.nombre}</span>
                </div>
            `).join("")}
        </div>
    `;

    pitchEl.innerHTML = crearFila(del) + crearFila(med) + crearFila(def) + crearFila(por);

    const suplentes = Array.isArray(partido.suplentes) ? partido.suplentes.join(" • ") : "Por confirmar";
    subsEl.innerHTML = `<strong>Suplentes:</strong> ${suplentes}`;
}

function renderTabla(filas) {
    const tbody = document.getElementById("tablaBody");
    if (!tbody) return;

    const listaLimitada = (filas || []).slice(0, MAX_EQUIPOS_TABLA);

    tbody.innerHTML = listaLimitada.map(f => {
        const dg = (f.gf || 0) - (f.gc || 0);
        const dgTexto = dg > 0 ? `+${dg}` : dg;
        const escudoSrc = f.escudo_url || (f.es_ivc ? "assets/escudo.png" : "");

        const escudoHtml = escudoSrc
            ? `<img src="${escudoSrc}" alt="Escudo ${f.equipo}" style="width:26px; height:26px; object-fit:contain; border-radius:50%; background:#fff; padding:2px; flex-shrink:0;" onerror="this.style.display='none'">`
            : `<span style="width:26px; height:26px; border-radius:50%; background:rgba(255,255,255,0.08); border:1px solid var(--border-color); display:inline-flex; align-items:center; justify-content:center; font-size:0.7rem; font-weight:700; flex-shrink:0;">${(f.equipo || "?").charAt(0).toUpperCase()}</span>`;

        return `
            <tr class="${f.es_ivc ? "highlight-ivc" : ""}">
                <td>${f.posicion}</td>
                <td>
                    <div style="display:flex; align-items:center; gap:0.65rem;">
                        ${escudoHtml}
                        <span>${f.equipo}</span>
                    </div>
                </td>
                <td>${f.pj}</td>
                <td>${f.pg}</td>
                <td>${f.pe}</td>
                <td>${f.pp}</td>
                <td>${f.gf}</td>
                <td>${f.gc}</td>
                <td>${dgTexto}</td>
                <td><strong>${f.pts}</strong></td>
            </tr>
        `;
    }).join("");
}

function obtenerEtiquetaPosicion(pos) {
    const mapa = {
        POR: "Portero",
        DEF: "Defensa",
        MED: "Mediocampista",
        DEL: "Delantero"
    };
    return mapa[(pos || "").toUpperCase()] || (pos || "Jugador");
}

function filtrarPlantilla(posicion, botonClickeado) {
    filtroPosicionActual = posicion;
    document.querySelectorAll("#filtrosPosicion button").forEach(btn => {
        btn.classList.remove("btn-primary");
        btn.classList.add("btn-outline");
    });
    if (botonClickeado) {
        botonClickeado.classList.remove("btn-outline");
        botonClickeado.classList.add("btn-primary");
    }
    renderPlantilla(jugadoresGlobal, filtroPosicionActual);
}

function renderPlantilla(jugadores, posicionFiltro = "ALL") {
    const grid = document.getElementById("plantillaGrid");
    if (!grid) return;

    const lista = posicionFiltro === "ALL"
        ? jugadores
        : jugadores.filter(j => (j.posicion || "").toUpperCase() === posicionFiltro);

    if (!lista.length) {
        grid.innerHTML = `<p style="color: var(--text-secondary);">No hay jugadores registrados en esta posición.</p>`;
        return;
    }

    grid.innerHTML = lista.map(j => {
        const dorsalFormateado = `#${String(j.dorsal ?? 0).padStart(2, "0")}`;
        const posTexto = obtenerEtiquetaPosicion(j.posicion);
        const edadTexto = j.edad ? `${j.edad} años` : "Edad N/D";
        const pj = j.partidos_jugados ?? 0;
        const goles = j.goles ?? 0;

        return `
            <div class="player-card" style="gap: 0.9rem;">
                <img src="${j.foto_url || 'assets/escudo.png'}" alt="${j.nombre}" style="width: 58px; height: 58px; border-radius: 50%; object-fit: cover; flex-shrink: 0; background: #fff; padding: 2px;">
                <div style="flex: 1; min-width: 0;">
                    <div style="display: flex; align-items: center; gap: 0.5rem;">
                        <span class="player-num">${dorsalFormateado}</span>
                        <h4 style="margin: 0;">${j.nombre}</h4>
                    </div>
                    <div style="color: var(--text-secondary); font-size: 0.84rem; margin-top: 0.15rem;">
                        ${posTexto} • ${edadTexto}
                    </div>
                    <div style="color: var(--text-secondary); font-size: 0.82rem; margin-top: 0.25rem;">
                        <strong>PJ:</strong> ${pj}  •  <strong>Goles:</strong> ${goles}
                    </div>
                </div>
            </div>
        `;
    }).join("");
}

function renderNoticias(noticias) {
    const grid = document.getElementById("noticiasGrid");
    if (!grid) return;

    grid.innerHTML = noticias.map(n => `
        <article class="media-card">
            <img src="${n.imagen_url || 'assets/escudo.png'}" alt="${n.titulo}">
            <div class="media-card-body">
                <span class="media-date">${n.fecha}</span>
                <h3>${n.titulo}</h3>
                <p>${n.resumen}</p>
                <button class="btn btn-outline" onclick="abrirNoticia(${n.id})">Leer crónica completa</button>
            </div>
        </article>
    `).join("");
}

function abrirNoticia(id) {
    const noticia = noticiasGlobal.find(n => n.id === id);
    if (!noticia) return;
    const modal = document.getElementById("noticiaModal");
    document.getElementById("modalTitulo").textContent = noticia.titulo;
    document.getElementById("modalFecha").textContent = `Publicado el ${noticia.fecha} • Prensa Oficial IVC`;
    document.getElementById("modalImg").src = noticia.imagen_url || "assets/escudo.png";
    document.getElementById("modalTexto").textContent = noticia.contenido;
    modal.classList.add("open");
}

function cerrarModal() {
    document.getElementById("noticiaModal").classList.remove("open");
}

function renderPrendas(prendas) {
    const grid = document.getElementById("prendasGrid");
    if (!grid) return;

    grid.innerHTML = prendas.map(p => {
        const precioCOP = new Intl.NumberFormat("es-CO", {
            style: "currency", currency: "COP", maximumFractionDigits: 0
        }).format(p.precio);

        const mensajeWA = encodeURIComponent(`Hola, me interesa comprar la prenda oficial de Independiente Valle del Cauca: ${p.nombre} (${precioCOP}).`);
        const linkWA = `https://wa.me/${WHATSAPP_TIENDA}?text=${mensajeWA}`;

        return `
            <div class="media-card">
                <img src="${p.imagen_url || 'assets/escudo.png'}" alt="${p.nombre}">
                <div class="media-card-body">
                    <span class="media-date">${p.categoria} • Tallas: ${p.tallas}</span>
                    <h3>${p.nombre}</h3>
                    <p>${p.descripcion || ""}</p>
                    <div class="price-tag">${precioCOP}</div>
                    <a href="${linkWA}" target="_blank" class="btn btn-primary">Pedir por WhatsApp</a>
                </div>
            </div>
        `;
    }).join("");
}