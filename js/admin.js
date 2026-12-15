let cacheNoticiasAdmin = [];
let cachePartidosAdmin = [];
let cacheTablaAdmin = [];
let cachePrendasAdmin = [];

document.addEventListener("DOMContentLoaded", async () => {
    const configAlert = document.getElementById("configAlert");
    if (!isSupabaseConfigured && configAlert) {
        configAlert.style.display = "block";
    }

    if (supabaseClient) {
        const { data: { session } } = await supabaseClient.auth.getSession();
        if (session) {
            mostrarDashboard(session.user.email);
        }
    }

    // Tabs navigation
    document.querySelectorAll(".tab-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
            document.querySelectorAll(".admin-panel").forEach(p => p.classList.remove("active"));
            btn.classList.add("active");
            document.getElementById(btn.dataset.target).classList.add("active");
        });
    });

    // Login Form
    document.getElementById("loginForm")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!supabaseClient) {
            alert("Primero configura SUPABASE_URL y SUPABASE_ANON_KEY en js/supabase.js");
            return;
        }
        const email = document.getElementById("loginEmail").value;
        const password = document.getElementById("loginPassword").value;

        const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
        if (error) {
            alert("Error al iniciar sesión: " + error.message);
        } else {
            mostrarDashboard(data.user.email);
        }
    });

    // Logout
    document.getElementById("logoutBtn")?.addEventListener("click", async () => {
        if (supabaseClient) await supabaseClient.auth.signOut();
        location.reload();
    });

    // Form Noticias (Crear y Editar)
    document.getElementById("formNoticia")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!supabaseClient) return;

        const editId = document.getElementById("noticiaEditId").value.trim();
        const noticiaAnterior = editId
            ? cacheNoticiasAdmin.find(item => String(item.id) === editId)
            : null;

        let imagenUrl = document.getElementById("noticiaImgUrl").value.trim();
        const fileInput = document.getElementById("noticiaFile");

        if (fileInput.files.length > 0) {
            const uploaded = await subirImagenStorage(fileInput.files[0], "noticias");
            if (!uploaded) return;
            imagenUrl = uploaded;
        } else if (!imagenUrl && noticiaAnterior) {
            imagenUrl = noticiaAnterior.imagen_url || "";
        }

        const payload = {
            titulo: document.getElementById("noticiaTitulo").value.trim(),
            fecha: document.getElementById("noticiaFecha").value,
            resumen: document.getElementById("noticiaResumen").value.trim(),
            contenido: document.getElementById("noticiaContenido").value.trim(),
            imagen_url: imagenUrl
        };

        if (editId) {
            const { error } = await supabaseClient
                .from("noticias")
                .update(payload)
                .eq("id", editId);

            if (error) {
                alert("Error actualizando noticia: " + error.message);
                return;
            }
            alert("¡Noticia actualizada con éxito!");
        } else {
            const { error } = await supabaseClient
                .from("noticias")
                .insert([payload]);

            if (error) {
                alert("Error publicando noticia: " + error.message);
                return;
            }
            alert("¡Noticia publicada con éxito!");
        }

        cancelarEdicionNoticia();
        cargarListasAdmin();
    });

    // Form Partidos y Alineación (Crear y Editar)
    document.getElementById("formPartido")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!supabaseClient) return;

        const editId = document.getElementById("partidoEditId").value.trim();

        const titularesRaw = document.getElementById("partidoTitulares").value.trim().split("\n");
        const titulares = titularesRaw.map(linea => {
            const [dorsal, nombre, pos] = linea.split(",").map(s => s.trim());
            return { dorsal: Number(dorsal) || 0, nombre: nombre || "Jugador", pos: (pos || "MED").toUpperCase() };
        });

        const suplentes = document.getElementById("partidoSuplentes").value
            .split(",")
            .map(s => s.trim())
            .filter(Boolean);

        const payload = {
            rival: document.getElementById("partidoRival").value.trim(),
            condicion: document.getElementById("partidoCondicion").value,
            fecha_hora: document.getElementById("partidoFechaHora").value,
            estadio: document.getElementById("partidoEstadio").value.trim(),
            competicion: document.getElementById("partidoCompeticion").value.trim(),
            estado: document.getElementById("partidoEstado").value,
            goles_ivc: Number(document.getElementById("partidoGolesIvc").value),
            goles_rival: Number(document.getElementById("partidoGolesRival").value),
            formacion: document.getElementById("partidoFormacion").value.trim(),
            titulares,
            suplentes
        };

        if (editId) {
            const { error } = await supabaseClient
                .from("partidos")
                .update(payload)
                .eq("id", editId);

            if (error) {
                alert("Error actualizando partido: " + error.message);
                return;
            }
            alert("¡Partido y alineación actualizados!");
        } else {
            const { error } = await supabaseClient
                .from("partidos")
                .insert([payload]);

            if (error) {
                alert("Error guardando partido: " + error.message);
                return;
            }
            alert("¡Partido y alineación guardados!");
        }

        cancelarEdicionPartido();
        cargarListasAdmin();
    });

    // Form Tabla Posiciones (Crear y Editar)
    document.getElementById("formTabla")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!supabaseClient) return;

        const editId = document.getElementById("tablaEditId").value.trim();

        const payload = {
            posicion: Number(document.getElementById("tablaPos").value),
            equipo: document.getElementById("tablaEquipo").value.trim(),
            pj: Number(document.getElementById("tablaPj").value),
            pg: Number(document.getElementById("tablaPg").value),
            pe: Number(document.getElementById("tablaPe").value),
            pp: Number(document.getElementById("tablaPp").value),
            gf: Number(document.getElementById("tablaGf").value),
            gc: Number(document.getElementById("tablaGc").value),
            pts: Number(document.getElementById("tablaPts").value),
            es_ivc: document.getElementById("tablaEsIvc").checked
        };

        if (editId) {
            const { error } = await supabaseClient
                .from("tabla_posiciones")
                .update(payload)
                .eq("id", editId);

            if (error) {
                alert("Error actualizando fila: " + error.message);
                return;
            }
            alert("¡Fila de la tabla actualizada!");
        } else {
            const { error } = await supabaseClient
                .from("tabla_posiciones")
                .insert([payload]);

            if (error) {
                alert("Error guardando fila: " + error.message);
                return;
            }
            alert("¡Fila agregada a la tabla!");
        }

        cancelarEdicionTabla();
        cargarListasAdmin();
    });

    // Form Prendas (Crear y Editar)
    document.getElementById("formPrenda")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!supabaseClient) return;

        const editId = document.getElementById("prendaEditId").value.trim();
        const prendaAnterior = editId
            ? cachePrendasAdmin.find(item => String(item.id) === editId)
            : null;

        let imagenUrl = document.getElementById("prendaImgUrl").value.trim();
        const fileInput = document.getElementById("prendaFile");

        if (fileInput.files.length > 0) {
            const uploaded = await subirImagenStorage(fileInput.files[0], "prendas");
            if (!uploaded) return;
            imagenUrl = uploaded;
        } else if (!imagenUrl && prendaAnterior) {
            imagenUrl = prendaAnterior.imagen_url || "";
        }

        const payload = {
            nombre: document.getElementById("prendaNombre").value.trim(),
            categoria: document.getElementById("prendaCategoria").value.trim(),
            precio: Number(document.getElementById("prendaPrecio").value),
            tallas: document.getElementById("prendaTallas").value.trim(),
            descripcion: document.getElementById("prendaDesc").value.trim(),
            imagen_url: imagenUrl,
            disponible: prendaAnterior ? (prendaAnterior.disponible ?? true) : true
        };

        if (editId) {
            const { error } = await supabaseClient
                .from("prendas")
                .update(payload)
                .eq("id", editId);

            if (error) {
                alert("Error actualizando prenda: " + error.message);
                return;
            }
            alert("¡Prenda actualizada con éxito!");
        } else {
            const { error } = await supabaseClient
                .from("prendas")
                .insert([payload]);

            if (error) {
                alert("Error publicando prenda: " + error.message);
                return;
            }
            alert("¡Prenda agregada al catálogo!");
        }

        cancelarEdicionPrenda();
        cargarListasAdmin();
    });
});

function mostrarDashboard(email) {
    document.getElementById("loginSection").style.display = "none";
    document.getElementById("dashboardSection").style.display = "block";
    document.getElementById("adminUserEmail").textContent = email;
    cargarListasAdmin();
}

// =========================================================================
// EDICIÓN - NOTICIAS
// =========================================================================
function editarNoticia(id) {
    const noticia = cacheNoticiasAdmin.find(item => String(item.id) === String(id));
    if (!noticia) return;

    document.getElementById("noticiaEditId").value = noticia.id;
    document.getElementById("noticiaTitulo").value = noticia.titulo || "";
    document.getElementById("noticiaFecha").value = noticia.fecha ? String(noticia.fecha).slice(0, 10) : "";
    document.getElementById("noticiaImgUrl").value = noticia.imagen_url || "";
    document.getElementById("noticiaFile").value = "";
    document.getElementById("noticiaResumen").value = noticia.resumen || "";
    document.getElementById("noticiaContenido").value = noticia.contenido || "";

    document.getElementById("tituloFormNoticia").textContent = "Editar Noticia";
    document.getElementById("btnGuardarNoticia").textContent = "Guardar Cambios";
    document.getElementById("btnCancelarNoticia").style.display = "inline-block";

    document.getElementById("formNoticia")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function cancelarEdicionNoticia() {
    document.getElementById("formNoticia")?.reset();
    document.getElementById("noticiaEditId").value = "";
    document.getElementById("tituloFormNoticia").textContent = "Publicar Nueva Noticia";
    document.getElementById("btnGuardarNoticia").textContent = "Publicar Noticia";
    document.getElementById("btnCancelarNoticia").style.display = "none";
}

// =========================================================================
// EDICIÓN - PARTIDOS Y ALINEACIONES
// =========================================================================
function formatearFechaHoraInput(valor) {
    if (!valor) return "";
    const fecha = new Date(valor);
    if (Number.isNaN(fecha.getTime())) {
        return String(valor).slice(0, 16);
    }
    const offsetMs = fecha.getTimezoneOffset() * 60000;
    return new Date(fecha.getTime() - offsetMs).toISOString().slice(0, 16);
}

function editarPartido(id) {
    const partido = cachePartidosAdmin.find(item => String(item.id) === String(id));
    if (!partido) return;

    const titularesTexto = Array.isArray(partido.titulares)
        ? partido.titulares.map(j => `${j.dorsal}, ${j.nombre}, ${j.pos}`).join("\n")
        : "";

    const suplentesTexto = Array.isArray(partido.suplentes)
        ? partido.suplentes.join(", ")
        : (partido.suplentes || "");

    document.getElementById("partidoEditId").value = partido.id;
    document.getElementById("partidoRival").value = partido.rival || "";
    document.getElementById("partidoCondicion").value = partido.condicion || "Local";
    document.getElementById("partidoFechaHora").value = formatearFechaHoraInput(partido.fecha_hora);
    document.getElementById("partidoEstadio").value = partido.estadio || "Estadio Francisco Rivera Escobar, Palmira";
    document.getElementById("partidoCompeticion").value = partido.competicion || "Torneo BetPlay Dimayor";
    document.getElementById("partidoEstado").value = partido.estado || "programado";
    document.getElementById("partidoGolesIvc").value = partido.goles_ivc ?? 0;
    document.getElementById("partidoGolesRival").value = partido.goles_rival ?? 0;
    document.getElementById("partidoFormacion").value = partido.formacion || "4-3-3";
    document.getElementById("partidoTitulares").value = titularesTexto;
    document.getElementById("partidoSuplentes").value = suplentesTexto;

    document.getElementById("tituloFormPartido").textContent = "Editar Partido / Alineación";
    document.getElementById("btnGuardarPartido").textContent = "Guardar Cambios";
    document.getElementById("btnCancelarPartido").style.display = "inline-block";

    document.getElementById("formPartido")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function cancelarEdicionPartido() {
    document.getElementById("formPartido")?.reset();
    document.getElementById("partidoEditId").value = "";
    document.getElementById("partidoEstadio").value = "Estadio Francisco Rivera Escobar, Palmira";
    document.getElementById("partidoCompeticion").value = "Torneo BetPlay Dimayor";
    document.getElementById("partidoFormacion").value = "4-3-3";
    document.getElementById("tituloFormPartido").textContent = "Registrar Partido / Alineación";
    document.getElementById("btnGuardarPartido").textContent = "Guardar Partido";
    document.getElementById("btnCancelarPartido").style.display = "none";
}

// =========================================================================
// EDICIÓN - TABLA DE POSICIONES
// =========================================================================
function editarTabla(id) {
    const fila = cacheTablaAdmin.find(item => String(item.id) === String(id));
    if (!fila) return;

    document.getElementById("tablaEditId").value = fila.id;
    document.getElementById("tablaPos").value = fila.posicion ?? 1;
    document.getElementById("tablaEquipo").value = fila.equipo || "";
    document.getElementById("tablaPj").value = fila.pj ?? 0;
    document.getElementById("tablaPg").value = fila.pg ?? 0;
    document.getElementById("tablaPe").value = fila.pe ?? 0;
    document.getElementById("tablaPp").value = fila.pp ?? 0;
    document.getElementById("tablaGf").value = fila.gf ?? 0;
    document.getElementById("tablaGc").value = fila.gc ?? 0;
    document.getElementById("tablaPts").value = fila.pts ?? 0;
    document.getElementById("tablaEsIvc").checked = Boolean(fila.es_ivc);

    document.getElementById("tituloFormTabla").textContent = "Editar Fila de la Tabla";
    document.getElementById("btnGuardarTabla").textContent = "Guardar Cambios";
    document.getElementById("btnCancelarTabla").style.display = "inline-block";

    document.getElementById("formTabla")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function cancelarEdicionTabla() {
    document.getElementById("formTabla")?.reset();
    document.getElementById("tablaEditId").value = "";
    document.getElementById("tituloFormTabla").textContent = "Agregar Equipo a la Tabla";
    document.getElementById("btnGuardarTabla").textContent = "Guardar Fila";
    document.getElementById("btnCancelarTabla").style.display = "none";
}

// =========================================================================
// EDICIÓN - PRENDAS DEPORTIVAS
// =========================================================================
function editarPrenda(id) {
    const prenda = cachePrendasAdmin.find(item => String(item.id) === String(id));
    if (!prenda) return;

    document.getElementById("prendaEditId").value = prenda.id;
    document.getElementById("prendaNombre").value = prenda.nombre || "";
    document.getElementById("prendaCategoria").value = prenda.categoria || "Juego";
    document.getElementById("prendaPrecio").value = prenda.precio ?? 0;
    document.getElementById("prendaTallas").value = prenda.tallas || "S, M, L, XL";
    document.getElementById("prendaImgUrl").value = prenda.imagen_url || "";
    document.getElementById("prendaFile").value = "";
    document.getElementById("prendaDesc").value = prenda.descripcion || "";

    document.getElementById("tituloFormPrenda").textContent = "Editar Prenda Deportiva";
    document.getElementById("btnGuardarPrenda").textContent = "Guardar Cambios";
    document.getElementById("btnCancelarPrenda").style.display = "inline-block";

    document.getElementById("formPrenda")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function cancelarEdicionPrenda() {
    document.getElementById("formPrenda")?.reset();
    document.getElementById("prendaEditId").value = "";
    document.getElementById("prendaCategoria").value = "Juego";
    document.getElementById("prendaTallas").value = "S, M, L, XL";
    document.getElementById("tituloFormPrenda").textContent = "Agregar Prenda Deportiva";
    document.getElementById("btnGuardarPrenda").textContent = "Publicar Prenda";
    document.getElementById("btnCancelarPrenda").style.display = "none";
}

async function subirImagenStorage(file, carpeta) {
    const ext = file.name.split(".").pop();
    const fileName = `${carpeta}/${Date.now()}.${ext}`;
    const { error } = await supabaseClient.storage.from("club-media").upload(fileName, file);
    if (error) {
        alert("Error subiendo imagen: " + error.message);
        return null;
    }
    const { data } = supabaseClient.storage.from("club-media").getPublicUrl(fileName);
    return data.publicUrl;
}

async function cargarListasAdmin() {
    if (!supabaseClient) return;

    const [noticias, partidos, tabla, prendas] = await Promise.all([
        supabaseClient.from("noticias").select("*").order("id", { ascending: false }),
        supabaseClient.from("partidos").select("*").order("id", { ascending: false }),
        supabaseClient.from("tabla_posiciones").select("*").order("posicion", { ascending: true }),
        supabaseClient.from("prendas").select("*").order("id", { ascending: false })
    ]);

    cacheNoticiasAdmin = noticias.data || [];
    cachePartidosAdmin = partidos.data || [];
    cacheTablaAdmin = tabla.data || [];
    cachePrendasAdmin = prendas.data || [];

    document.getElementById("adminListaNoticias").innerHTML = cacheNoticiasAdmin.map(n => `
        <div class="match-card-item" style="display:flex; justify-content:space-between; align-items:center; gap:0.75rem;">
            <div>
                <strong>${n.titulo}</strong><br>
                <small style="color:var(--text-secondary)">${n.fecha}</small>
            </div>
            <div style="display:flex; gap:0.5rem; flex-shrink:0;">
                <button type="button" class="btn btn-outline" style="padding:0.4rem 0.75rem;" onclick="editarNoticia('${n.id}')">Editar</button>
                <button type="button" class="btn-danger" onclick="eliminarRegistro('noticias', '${n.id}')">Eliminar</button>
            </div>
        </div>
    `).join("");

    document.getElementById("adminListaPartidos").innerHTML = cachePartidosAdmin.map(p => `
        <div class="match-card-item" style="display:flex; justify-content:space-between; align-items:center; gap:0.75rem;">
            <div>
                <strong>IVC vs ${p.rival}</strong> (${p.goles_ivc} - ${p.goles_rival})<br>
                <small style="color:var(--text-secondary)">${p.estado.toUpperCase()} • ${p.formacion}</small>
            </div>
            <div style="display:flex; gap:0.5rem; flex-shrink:0;">
                <button type="button" class="btn btn-outline" style="padding:0.4rem 0.75rem;" onclick="editarPartido('${p.id}')">Editar</button>
                <button type="button" class="btn-danger" onclick="eliminarRegistro('partidos', '${p.id}')">Eliminar</button>
            </div>
        </div>
    `).join("");

    document.getElementById("adminListaTabla").innerHTML = cacheTablaAdmin.map(t => `
        <div class="match-card-item" style="display:flex; justify-content:space-between; align-items:center; gap:0.75rem;">
            <div>
                <strong>#${t.posicion} ${t.equipo}</strong> — ${t.pts} pts (PJ: ${t.pj})
            </div>
            <div style="display:flex; gap:0.5rem; flex-shrink:0;">
                <button type="button" class="btn btn-outline" style="padding:0.4rem 0.75rem;" onclick="editarTabla('${t.id}')">Editar</button>
                <button type="button" class="btn-danger" onclick="eliminarRegistro('tabla_posiciones', '${t.id}')">Eliminar</button>
            </div>
        </div>
    `).join("");

    document.getElementById("adminListaPrendas").innerHTML = cachePrendasAdmin.map(pr => `
        <div class="match-card-item" style="display:flex; justify-content:space-between; align-items:center; gap:0.75rem;">
            <div>
                <strong>${pr.nombre}</strong> — $${Number(pr.precio).toLocaleString("es-CO")}<br>
                <small style="color:var(--text-secondary)">Tallas: ${pr.tallas}</small>
            </div>
            <div style="display:flex; gap:0.5rem; flex-shrink:0;">
                <button type="button" class="btn btn-outline" style="padding:0.4rem 0.75rem;" onclick="editarPrenda('${pr.id}')">Editar</button>
                <button type="button" class="btn-danger" onclick="eliminarRegistro('prendas', '${pr.id}')">Eliminar</button>
            </div>
        </div>
    `).join("");
}

async function eliminarRegistro(tabla, id) {
    if (!confirm("¿Seguro que quieres eliminar este registro?")) return;
    const { error } = await supabaseClient.from(tabla).delete().eq("id", id);
    if (error) alert("Error eliminando: " + error.message);
    else {
        if (tabla === "noticias" && document.getElementById("noticiaEditId").value === String(id)) {
            cancelarEdicionNoticia();
        }
        if (tabla === "partidos" && document.getElementById("partidoEditId").value === String(id)) {
            cancelarEdicionPartido();
        }
        if (tabla === "tabla_posiciones" && document.getElementById("tablaEditId").value === String(id)) {
            cancelarEdicionTabla();
        }
        if (tabla === "prendas" && document.getElementById("prendaEditId").value === String(id)) {
            cancelarEdicionPrenda();
        }
        cargarListasAdmin();
    }
}