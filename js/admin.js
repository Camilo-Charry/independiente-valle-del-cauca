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

    // Form Noticias
    document.getElementById("formNoticia")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!supabaseClient) return;

        let imagenUrl = document.getElementById("noticiaImgUrl").value;
        const fileInput = document.getElementById("noticiaFile");

        if (fileInput.files.length > 0) {
            const uploaded = await subirImagenStorage(fileInput.files[0], "noticias");
            if (uploaded) imagenUrl = uploaded;
        }

        const payload = {
            titulo: document.getElementById("noticiaTitulo").value,
            fecha: document.getElementById("noticiaFecha").value,
            resumen: document.getElementById("noticiaResumen").value,
            contenido: document.getElementById("noticiaContenido").value,
            imagen_url: imagenUrl
        };

        const { error } = await supabaseClient.from("noticias").insert([payload]);
        if (error) alert("Error: " + error.message);
        else {
            alert("¡Noticia publicada con éxito!");
            e.target.reset();
            cargarListasAdmin();
        }
    });

    // Form Partidos y Alineación
    document.getElementById("formPartido")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!supabaseClient) return;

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
            rival: document.getElementById("partidoRival").value,
            condicion: document.getElementById("partidoCondicion").value,
            fecha_hora: document.getElementById("partidoFechaHora").value,
            estadio: document.getElementById("partidoEstadio").value,
            competicion: document.getElementById("partidoCompeticion").value,
            estado: document.getElementById("partidoEstado").value,
            goles_ivc: Number(document.getElementById("partidoGolesIvc").value),
            goles_rival: Number(document.getElementById("partidoGolesRival").value),
            formacion: document.getElementById("partidoFormacion").value,
            titulares,
            suplentes
        };

        const { error } = await supabaseClient.from("partidos").insert([payload]);
        if (error) alert("Error: " + error.message);
        else {
            alert("¡Partido y alineación guardados!");
            e.target.reset();
            cargarListasAdmin();
        }
    });

    // Form Tabla Posiciones
    document.getElementById("formTabla")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!supabaseClient) return;

        const payload = {
            posicion: Number(document.getElementById("tablaPos").value),
            equipo: document.getElementById("tablaEquipo").value,
            pj: Number(document.getElementById("tablaPj").value),
            pg: Number(document.getElementById("tablaPg").value),
            pe: Number(document.getElementById("tablaPe").value),
            pp: Number(document.getElementById("tablaPp").value),
            gf: Number(document.getElementById("tablaGf").value),
            gc: Number(document.getElementById("tablaGc").value),
            pts: Number(document.getElementById("tablaPts").value),
            es_ivc: document.getElementById("tablaEsIvc").checked
        };

        const { error } = await supabaseClient.from("tabla_posiciones").insert([payload]);
        if (error) alert("Error: " + error.message);
        else {
            alert("¡Fila agregada a la tabla!");
            e.target.reset();
            cargarListasAdmin();
        }
    });

    // Form Prendas
    document.getElementById("formPrenda")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!supabaseClient) return;

        let imagenUrl = document.getElementById("prendaImgUrl").value;
        const fileInput = document.getElementById("prendaFile");

        if (fileInput.files.length > 0) {
            const uploaded = await subirImagenStorage(fileInput.files[0], "prendas");
            if (uploaded) imagenUrl = uploaded;
        }

        const payload = {
            nombre: document.getElementById("prendaNombre").value,
            categoria: document.getElementById("prendaCategoria").value,
            precio: Number(document.getElementById("prendaPrecio").value),
            tallas: document.getElementById("prendaTallas").value,
            descripcion: document.getElementById("prendaDesc").value,
            imagen_url: imagenUrl,
            disponible: true
        };

        const { error } = await supabaseClient.from("prendas").insert([payload]);
        if (error) alert("Error: " + error.message);
        else {
            alert("¡Prenda agregada al catálogo!");
            e.target.reset();
            cargarListasAdmin();
        }
    });
});

function mostrarDashboard(email) {
    document.getElementById("loginSection").style.display = "none";
    document.getElementById("dashboardSection").style.display = "block";
    document.getElementById("adminUserEmail").textContent = email;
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

async function cargarListasAdmin() {
    if (!supabaseClient) return;

    const [noticias, partidos, tabla, prendas] = await Promise.all([
        supabaseClient.from("noticias").select("*").order("id", { ascending: false }),
        supabaseClient.from("partidos").select("*").order("id", { ascending: false }),
        supabaseClient.from("tabla_posiciones").select("*").order("posicion", { ascending: true }),
        supabaseClient.from("prendas").select("*").order("id", { ascending: false })
    ]);

    document.getElementById("adminListaNoticias").innerHTML = (noticias.data || []).map(n => `
        <div class="match-card-item" style="display:flex; justify-content:space-between; align-items:center;">
            <div>
                <strong>${n.titulo}</strong><br>
                <small style="color:var(--text-secondary)">${n.fecha}</small>
            </div>
            <button class="btn-danger" onclick="eliminarRegistro('noticias', ${n.id})">Eliminar</button>
        </div>
    `).join("");

    document.getElementById("adminListaPartidos").innerHTML = (partidos.data || []).map(p => `
        <div class="match-card-item" style="display:flex; justify-content:space-between; align-items:center;">
            <div>
                <strong>IVC vs ${p.rival}</strong> (${p.goles_ivc} - ${p.goles_rival})<br>
                <small style="color:var(--text-secondary)">${p.estado.toUpperCase()} • ${p.formacion}</small>
            </div>
            <button class="btn-danger" onclick="eliminarRegistro('partidos', ${p.id})">Eliminar</button>
        </div>
    `).join("");

    document.getElementById("adminListaTabla").innerHTML = (tabla.data || []).map(t => `
        <div class="match-card-item" style="display:flex; justify-content:space-between; align-items:center;">
            <div>
                <strong>#${t.posicion} ${t.equipo}</strong> — ${t.pts} pts (PJ: ${t.pj})
            </div>
            <button class="btn-danger" onclick="eliminarRegistro('tabla_posiciones', ${t.id})">Eliminar</button>
        </div>
    `).join("");

    document.getElementById("adminListaPrendas").innerHTML = (prendas.data || []).map(pr => `
        <div class="match-card-item" style="display:flex; justify-content:space-between; align-items:center;">
            <div>
                <strong>${pr.nombre}</strong> — $${Number(pr.precio).toLocaleString("es-CO")}<br>
                <small style="color:var(--text-secondary)">Tallas: ${pr.tallas}</small>
            </div>
            <button class="btn-danger" onclick="eliminarRegistro('prendas', ${pr.id})">Eliminar</button>
        </div>
    `).join("");
}

async function eliminarRegistro(tabla, id) {
    if (!confirm("¿Seguro que quieres eliminar este registro?")) return;
    const { error } = await supabaseClient.from(tabla).delete().eq("id", id);
    if (error) alert("Error eliminando: " + error.message);
    else cargarListasAdmin();
}
