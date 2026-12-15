let cacheNoticiasAdmin = [];
let cachePartidosAdmin = [];
let cacheTablaAdmin = [];
let cachePrendasAdmin = [];
let cacheJugadoresAdmin = [];

const MAX_EQUIPOS_TABLA = 16;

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

    // Form Tabla Posiciones (Crear y Editar hasta 16 equipos con escudo_url)
    document.getElementById("formTabla")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!supabaseClient) return;

        const editId = document.getElementById("tablaEditId").value.trim();
        const filaAnterior = editId
            ? cacheTablaAdmin.find(item => String(item.id) === editId)
            : null;

        if (!editId && cacheTablaAdmin.length >= MAX_EQUIPOS_TABLA) {
            alert(`Solo se permiten hasta ${MAX_EQUIPOS_TABLA} equipos en la tabla. Edita o elimina una fila existente.`);
            return;
        }

        let escudoUrl = document.getElementById("tablaEscudoUrl").value.trim();
        const fileInput = document.getElementById("tablaEscudoFile");

        if (fileInput && fileInput.files.length > 0) {
            const uploaded = await subirImagenStorage(fileInput.files[0], "escudos");
            if (!uploaded) return;
            escudoUrl = uploaded;
        } else if (!escudoUrl && filaAnterior) {
            escudoUrl = filaAnterior.escudo_url || "";
        }

        const esIvc = document.getElementById("tablaEsIvc").checked;
        if (!escudoUrl && esIvc) {
            escudoUrl = "assets/escudo.png";
        }

        const payload = {
            posicion: Number(document.getElementById("tablaPos").value),
            equipo: document.getElementById("tablaEquipo").value.trim(),
            escudo_url: escudoUrl,
            pj: Number(document.getElementById("tablaPj").value),
            pg: Number(document.getElementById("tablaPg").value),
            pe: Number(document.getElementById("tablaPe").value),
            pp: Number(document.getElementById("tablaPp").value),
            gf: Number(document.getElementById("tablaGf").value),
            gc: Number(document.getElementById("tablaGc").value),
            pts: Number(document.getElementById("tablaPts").value),
            es_ivc: esIvc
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

    // Form Jugador Individual (Crear y Editar)
    document.getElementById("formJugador")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!supabaseClient) return;

        const editId = document.getElementById("jugadorEditId").value.trim();
        const jugadorAnterior = editId
            ? cacheJugadoresAdmin.find(item => String(item.id) === editId)
            : null;

        let fotoUrl = document.getElementById("jugadorImgUrl").value.trim();
        const fileInput = document.getElementById("jugadorFile");

        if (fileInput.files.length > 0) {
            const uploaded = await subirImagenStorage(fileInput.files[0], "plantilla");
            if (!uploaded) return;
            fotoUrl = uploaded;
        } else if (!fotoUrl && jugadorAnterior) {
            fotoUrl = jugadorAnterior.foto_url || "";
        }

        const edadVal = document.getElementById("jugadorEdad").value.trim();

        const payload = {
            dorsal: Number(document.getElementById("jugadorDorsal").value) || 0,
            nombre: document.getElementById("jugadorNombre").value.trim(),
            posicion: document.getElementById("jugadorPosicion").value.toUpperCase(),
            edad: edadVal !== "" ? Number(edadVal) : null,
            goles: Number(document.getElementById("jugadorGoles").value) || 0,
            partidos_jugados: Number(document.getElementById("jugadorPj").value) || 0,
            foto_url: fotoUrl
        };

        if (editId) {
            const { error } = await supabaseClient
                .from("jugadores")
                .update(payload)
                .eq("id", editId);

            if (error) {
                alert("Error actualizando jugador: " + error.message);
                return;
            }
            alert("¡Jugador actualizado con éxito!");
        } else {
            const { error } = await supabaseClient
                .from("jugadores")
                .insert([payload]);

            if (error) {
                alert("Error agregando jugador: " + error.message);
                return;
            }
            alert("¡Jugador agregado a la plantilla!");
        }

        cancelarEdicionJugador();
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
// EDICIÓN E IMPORTACIÓN CSV - TABLA DE POSICIONES (16 EQUIPOS)
// =========================================================================
function editarTabla(id) {
    const fila = cacheTablaAdmin.find(item => String(item.id) === String(id));
    if (!fila) return;

    document.getElementById("tablaEditId").value = fila.id;
    document.getElementById("tablaPos").value = fila.posicion ?? 1;
    document.getElementById("tablaEquipo").value = fila.equipo || "";
    if (document.getElementById("tablaEscudoUrl")) {
        document.getElementById("tablaEscudoUrl").value = fila.escudo_url || "";
    }
    if (document.getElementById("tablaEscudoFile")) {
        document.getElementById("tablaEscudoFile").value = "";
    }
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
    if (document.getElementById("tablaEscudoUrl")) {
        document.getElementById("tablaEscudoUrl").value = "";
    }
    document.getElementById("tituloFormTabla").textContent = "Agregar Equipo a la Tabla";
    document.getElementById("btnGuardarTabla").textContent = "Guardar Fila";
    document.getElementById("btnCancelarTabla").style.display = "none";
}

function descargarPlantillaCsvTabla() {
    const contenido = [
        "posicion,equipo,escudo_url,pj,pg,pe,pp,gf,gc,pts,es_ivc",
        "1,Independiente Valle del Cauca,assets/escudo.png,0,0,0,0,0,0,0,true",
        "2,Atlético F. C.,,0,0,0,0,0,0,0,false",
        "3,Barranquilla F. C.,,0,0,0,0,0,0,0,false",
        "4,Boca Juniors de Cali.,,0,0,0,0,0,0,0,false",
        "5,Bogotá F. C.,,0,0,0,0,0,0,0,false",
        "6,Boyacá Chicó.,,0,0,0,0,0,0,0,false",
        "7,Inter de Palmira.,,0,0,0,0,0,0,0,false",
        "8,Itagüí Leones.,,0,0,0,0,0,0,0,false",
        "9,Jaguares.,,0,0,0,0,0,0,0,false",
        "10,Orsomarso.,,0,0,0,0,0,0,0,false",
        "11,Patriotas.,,0,0,0,0,0,0,0,false",
        "12,Envigado F. C.,,0,0,0,0,0,0,0,false",
        "13,Real Cundinamarca.,,0,0,0,0,0,0,0,false",
        "14,Real Santander.,,0,0,0,0,0,0,0,false",
        "15,Tigres F. C.,,0,0,0,0,0,0,0,false",
        "16,Unión Magdalena.,,0,0,0,0,0,0,0,false"
    ].join("\n");

    const blob = new Blob(["\uFEFF" + contenido], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "tabla_posiciones_2027_16_equipos.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

async function importarCsvTabla(reemplazarTodo = false) {
    if (!supabaseClient) return;

    const fileInput = document.getElementById("tablaCsvFile");
    if (!fileInput || fileInput.files.length === 0) {
        alert("Selecciona primero un archivo .CSV con los equipos de la tabla.");
        return;
    }

    const texto = await fileInput.files[0].text();
    const lineas = texto
        .replace(/^\uFEFF/, "")
        .split(/\r?\n/)
        .map(l => l.trim())
        .filter(Boolean);

    if (lineas.length < 2) {
        alert("El archivo CSV debe tener encabezados y al menos un equipo.");
        return;
    }

    const separador = lineas[0].includes(";") ? ";" : ",";
    const encabezados = parsearLineaCsv(lineas[0], separador).map(h => h.toLowerCase());

    const idxPos = encabezados.findIndex(h => h.includes("pos") || h === "#");
    const idxEquipo = encabezados.findIndex(h => h.includes("equipo") || h.includes("club") || h.includes("nombre"));
    const idxEscudo = encabezados.findIndex(h => h.includes("escudo") || h.includes("img") || h.includes("url"));
    const idxPj = encabezados.findIndex(h => h === "pj" || h.includes("jugados"));
    const idxPg = encabezados.findIndex(h => h === "pg" || h.includes("ganados"));
    const idxPe = encabezados.findIndex(h => h === "pe" || h.includes("empatados"));
    const idxPp = encabezados.findIndex(h => h === "pp" || h.includes("perdidos"));
    const idxGf = encabezados.findIndex(h => h === "gf" || h.includes("favor"));
    const idxGc = encabezados.findIndex(h => h === "gc" || h.includes("contra"));
    const idxPts = encabezados.findIndex(h => h === "pts" || h.includes("puntos"));
    const idxIvc = encabezados.findIndex(h => h.includes("ivc"));

    if (idxEquipo === -1) {
        alert("No se encontró la columna 'equipo' en el encabezado del CSV.");
        return;
    }

    const registros = [];
    for (let i = 1; i < lineas.length; i++) {
        if (registros.length >= MAX_EQUIPOS_TABLA) break;
        const cols = parsearLineaCsv(lineas[i], separador);
        const equipo = (cols[idxEquipo] || "").trim();
        if (!equipo) continue;

        const ivcRaw = idxIvc !== -1 ? (cols[idxIvc] || "").trim().toLowerCase() : "";
        const esIvc = ["true", "1", "si", "sí", "yes"].includes(ivcRaw) ||
            equipo.toLowerCase().includes("independiente valle del cauca");

        let escudoUrl = idxEscudo !== -1 ? (cols[idxEscudo] || "").trim() : "";
        if (!escudoUrl && esIvc) {
            escudoUrl = "assets/escudo.png";
        }

        registros.push({
            posicion: idxPos !== -1 ? (Number(cols[idxPos]) || (registros.length + 1)) : (registros.length + 1),
            equipo,
            escudo_url: escudoUrl,
            pj: idxPj !== -1 ? (Number(cols[idxPj]) || 0) : 0,
            pg: idxPg !== -1 ? (Number(cols[idxPg]) || 0) : 0,
            pe: idxPe !== -1 ? (Number(cols[idxPe]) || 0) : 0,
            pp: idxPp !== -1 ? (Number(cols[idxPp]) || 0) : 0,
            gf: idxGf !== -1 ? (Number(cols[idxGf]) || 0) : 0,
            gc: idxGc !== -1 ? (Number(cols[idxGc]) || 0) : 0,
            pts: idxPts !== -1 ? (Number(cols[idxPts]) || 0) : 0,
            es_ivc: esIvc
        });
    }

    if (registros.length === 0) {
        alert("No se encontraron equipos válidos en el CSV.");
        return;
    }

    if (!reemplazarTodo && (cacheTablaAdmin.length + registros.length > MAX_EQUIPOS_TABLA)) {
        alert(`Solo se permiten hasta ${MAX_EQUIPOS_TABLA} equipos en total (actualmente tienes ${cacheTablaAdmin.length}). Usa "Reemplazar Tabla" si quieres cargar los 16 desde cero.`);
        return;
    }

    if (reemplazarTodo) {
        const confirmar = confirm("Esto borrará los equipos actuales de la tabla y cargará los del CSV. ¿Continuar?");
        if (!confirmar) return;
    }

    const btnAdd = document.getElementById("btnImportarCsvTabla");
    const btnReplace = document.getElementById("btnReemplazarCsvTabla");
    if (btnAdd) btnAdd.disabled = true;
    if (btnReplace) btnReplace.disabled = true;

    if (reemplazarTodo && cacheTablaAdmin.length > 0) {
        const idsActuales = cacheTablaAdmin.map(item => item.id);
        const { error: delError } = await supabaseClient
            .from("tabla_posiciones")
            .delete()
            .in("id", idsActuales);

        if (delError) {
            if (btnAdd) btnAdd.disabled = false;
            if (btnReplace) btnReplace.disabled = false;
            alert("Error limpiando tabla anterior: " + delError.message);
            return;
        }
    }

    const { error } = await supabaseClient.from("tabla_posiciones").insert(registros);

    if (btnAdd) btnAdd.disabled = false;
    if (btnReplace) btnReplace.disabled = false;

    if (error) {
        alert("Error importando tabla: " + error.message);
        return;
    }

    alert(`¡Se cargaron ${registros.length} equipos en la tabla de posiciones!`);
    fileInput.value = "";
    cargarListasAdmin();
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

// =========================================================================
// EDICIÓN E IMPORTACIÓN CSV - PLANTILLA (JUGADORES)
// =========================================================================
function editarJugador(id) {
    const jugador = cacheJugadoresAdmin.find(item => String(item.id) === String(id));
    if (!jugador) return;

    document.getElementById("jugadorEditId").value = jugador.id;
    document.getElementById("jugadorDorsal").value = jugador.dorsal ?? 0;
    document.getElementById("jugadorNombre").value = jugador.nombre || "";
    document.getElementById("jugadorPosicion").value = (jugador.posicion || "MED").toUpperCase();
    document.getElementById("jugadorEdad").value = jugador.edad ?? "";
    document.getElementById("jugadorPj").value = jugador.partidos_jugados ?? 0;
    document.getElementById("jugadorGoles").value = jugador.goles ?? 0;
    document.getElementById("jugadorImgUrl").value = jugador.foto_url || "";
    document.getElementById("jugadorFile").value = "";

    document.getElementById("tituloFormJugador").textContent = "Editar Jugador";
    document.getElementById("btnGuardarJugador").textContent = "Guardar Cambios";
    document.getElementById("btnCancelarJugador").style.display = "inline-block";

    document.getElementById("formJugador")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function cancelarEdicionJugador() {
    document.getElementById("formJugador")?.reset();
    document.getElementById("jugadorEditId").value = "";
    document.getElementById("jugadorPosicion").value = "MED";
    document.getElementById("jugadorPj").value = 0;
    document.getElementById("jugadorGoles").value = 0;
    document.getElementById("tituloFormJugador").textContent = "Agregar Jugador Individual";
    document.getElementById("btnGuardarJugador").textContent = "Guardar Jugador";
    document.getElementById("btnCancelarJugador").style.display = "none";
}

function descargarPlantillaCsvJugadores() {
    const contenido = [
        "dorsal,nombre,posicion,edad,goles,partidos_jugados,foto_url",
        "1,S. Montoya,POR,28,0,18,",
        "4,Héctor Lisandro Moreyra,DEF,29,2,20,",
        "8,William López,MED,25,3,21,",
        "9,Lucas Farías,DEL,27,11,22,"
    ].join("\n");

    const blob = new Blob(["\uFEFF" + contenido], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "plantilla_ivc_jugadores.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

function parsearLineaCsv(linea, separador) {
    const resultado = [];
    let actual = "";
    let enComillas = false;

    for (let i = 0; i < linea.length; i++) {
        const char = linea[i];
        if (char === '"') {
            enComillas = !enComillas;
        } else if (char === separador && !enComillas) {
            resultado.push(actual.trim());
            actual = "";
        } else {
            actual += char;
        }
    }
    resultado.push(actual.trim());
    return resultado;
}

async function importarCsvJugadores() {
    if (!supabaseClient) return;

    const fileInput = document.getElementById("jugadoresCsvFile");
    if (!fileInput || fileInput.files.length === 0) {
        alert("Selecciona primero un archivo .CSV con los jugadores.");
        return;
    }

    const texto = await fileInput.files[0].text();
    const lineas = texto
        .replace(/^\uFEFF/, "")
        .split(/\r?\n/)
        .map(l => l.trim())
        .filter(Boolean);

    if (lineas.length < 2) {
        alert("El archivo CSV debe tener una fila de encabezados y al menos un jugador.");
        return;
    }

    const separador = lineas[0].includes(";") ? ";" : ",";
    const encabezados = parsearLineaCsv(lineas[0], separador).map(h => h.toLowerCase());

    const idxDorsal = encabezados.findIndex(h => h.includes("dorsal") || h === "numero" || h === "#");
    const idxNombre = encabezados.findIndex(h => h.includes("nombre"));
    const idxPos = encabezados.findIndex(h => h.includes("pos"));
    const idxEdad = encabezados.findIndex(h => h.includes("edad"));
    const idxGoles = encabezados.findIndex(h => h.includes("gol"));
    const idxPj = encabezados.findIndex(h => h.includes("partido") || h === "pj");
    const idxFoto = encabezados.findIndex(h => h.includes("foto") || h.includes("img") || h.includes("url"));

    if (idxNombre === -1) {
        alert("No se encontró la columna 'nombre' en el encabezado del CSV.");
        return;
    }

    const registros = [];
    for (let i = 1; i < lineas.length; i++) {
        const cols = parsearLineaCsv(lineas[i], separador);
        const nombre = (cols[idxNombre] || "").trim();
        if (!nombre) continue;

        const posRaw = idxPos !== -1 ? (cols[idxPos] || "MED").toUpperCase() : "MED";
        let posicion = "MED";
        if (posRaw.startsWith("POR") || posRaw.startsWith("ARQ")) posicion = "POR";
        else if (posRaw.startsWith("DEF")) posicion = "DEF";
        else if (posRaw.startsWith("DEL")) posicion = "DEL";

        const edadRaw = idxEdad !== -1 ? (cols[idxEdad] || "").trim() : "";

        registros.push({
            dorsal: idxDorsal !== -1 ? (Number(cols[idxDorsal]) || 0) : 0,
            nombre,
            posicion,
            edad: edadRaw !== "" && !Number.isNaN(Number(edadRaw)) ? Number(edadRaw) : null,
            goles: idxGoles !== -1 ? (Number(cols[idxGoles]) || 0) : 0,
            partidos_jugados: idxPj !== -1 ? (Number(cols[idxPj]) || 0) : 0,
            foto_url: idxFoto !== -1 ? (cols[idxFoto] || "").trim() : ""
        });
    }

    if (registros.length === 0) {
        alert("No se encontraron jugadores válidos para importar.");
        return;
    }

    const btnImportar = document.getElementById("btnImportarCsvJugadores");
    if (btnImportar) {
        btnImportar.disabled = true;
        btnImportar.textContent = `Importando ${registros.length} jugadores...`;
    }

    const { error } = await supabaseClient.from("jugadores").insert(registros);

    if (btnImportar) {
        btnImportar.disabled = false;
        btnImportar.textContent = "Importar Jugadores desde CSV";
    }

    if (error) {
        alert("Error importando jugadores: " + error.message);
        return;
    }

    alert(`¡Se importaron ${registros.length} jugadores correctamente!`);
    fileInput.value = "";
    cargarListasAdmin();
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

async function eliminarRegistro(tabla, id) {
    if (!supabaseClient) return;
    if (!confirm("¿Seguro que deseas eliminar este registro?")) return;

    const { error } = await supabaseClient
        .from(tabla)
        .delete()
        .eq("id", id);

    if (error) {
        alert("Error eliminando registro: " + error.message);
        return;
    }

    cargarListasAdmin();
}

async function cargarListasAdmin() {
    if (!supabaseClient) return;

    const [noticias, partidos, tabla, prendas, jugadores] = await Promise.all([
        supabaseClient.from("noticias").select("*").order("id", { ascending: false }),
        supabaseClient.from("partidos").select("*").order("id", { ascending: false }),
        supabaseClient.from("tabla_posiciones").select("*").order("posicion", { ascending: true }).limit(MAX_EQUIPOS_TABLA),
        supabaseClient.from("prendas").select("*").order("id", { ascending: false }),
        supabaseClient.from("jugadores").select("*").order("dorsal", { ascending: true })
    ]);

    cacheNoticiasAdmin = noticias.data || [];
    cachePartidosAdmin = partidos.data || [];
    cacheTablaAdmin = (tabla.data || []).slice(0, MAX_EQUIPOS_TABLA);
    cachePrendasAdmin = prendas.data || [];
    cacheJugadoresAdmin = jugadores.data || [];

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

    const totalTablaEl = document.getElementById("totalTablaCount");
    if (totalTablaEl) totalTablaEl.textContent = cacheTablaAdmin.length;

    document.getElementById("adminListaTabla").innerHTML = cacheTablaAdmin.map(t => {
        const escudoSrc = t.escudo_url || (t.es_ivc ? "assets/escudo.png" : "");
        return `
        <div class="match-card-item" style="display:flex; justify-content:space-between; align-items:center; gap:0.75rem;">
            <div style="display:flex; align-items:center; gap:0.75rem; min-width:0;">
                ${escudoSrc ? `<img src="${escudoSrc}" alt="${t.equipo}" style="width:32px; height:32px; object-fit:contain; border-radius:50%; background:#fff; padding:2px; flex-shrink:0;" onerror="this.style.display='none'">` : ""}
                <div>
                    <strong>#${t.posicion} ${t.equipo}</strong> — ${t.pts} pts (PJ: ${t.pj})<br>
                    <small style="color:var(--text-secondary)">PG: ${t.pg} • PE: ${t.pe} • PP: ${t.pp} • DG: ${(t.gf ?? 0) - (t.gc ?? 0)}</small>
                </div>
            </div>
            <div style="display:flex; gap:0.5rem; flex-shrink:0;">
                <button type="button" class="btn btn-outline" style="padding:0.4rem 0.75rem;" onclick="editarTabla('${t.id}')">Editar</button>
                <button type="button" class="btn-danger" onclick="eliminarRegistro('tabla_posiciones', '${t.id}')">Eliminar</button>
            </div>
        </div>
    `;
    }).join("");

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

    const totalEl = document.getElementById("totalJugadoresCount");
    if (totalEl) totalEl.textContent = cacheJugadoresAdmin.length;

    document.getElementById("adminListaJugadores").innerHTML = cacheJugadoresAdmin.map(j => `
        <div class="match-card-item" style="display:flex; justify-content:space-between; align-items:center; gap:0.75rem;">
            <div>
                <strong>#${String(j.dorsal ?? 0).padStart(2, "0")} ${j.nombre}</strong> (${j.posicion})<br>
                <small style="color:var(--text-secondary)">${j.edad ? `${j.edad} años • ` : ""}PJ: ${j.partidos_jugados ?? 0} • Goles: ${j.goles ?? 0}</small>
            </div>
            <div style="display:flex; gap:0.5rem; flex-shrink:0;">
                <button type="button" class="btn btn-outline" style="padding:0.4rem 0.75rem;" onclick="editarJugador('${j.id}')">Editar</button>
                <button type="button" class="btn-danger" onclick="eliminarRegistro('jugadores', '${j.id}')">Eliminar</button>
            </div>
        </div>
    `).join("");
}