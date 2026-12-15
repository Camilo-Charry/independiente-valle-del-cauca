// =========================================================================
// CONFIGURACIÓN DE SUPABASE - INDEPENDIENTE VALLE DEL CAUCA
// =========================================================================
const SUPABASE_URL = "https://wxcbwalkteikdjkfjekd.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_IjDWfylUcj-zJqNbrSqjVg_t3FBJBT0";

// Número de WhatsApp oficial para pedidos de prendas (con código de país 57)
const WHATSAPP_TIENDA = "573000000000";

const isSupabaseConfigured =
    SUPABASE_URL !== "https://TU-PROYECTO.supabase.co" &&
    SUPABASE_ANON_KEY !== "TU-ANON-PUBLIC-KEY";

const supabaseClient = isSupabaseConfigured
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

// Datos de respaldo (Demo) para que la web luzca completa incluso antes de conectar Supabase
const DEMO_DATA = {
    noticias: [
        {
            id: 1,
            titulo: "Cierre luchado en Palmira: empate 1-1 frente a Envigado en los cuadrangulares",
            resumen: "Independiente Valle del Cauca cerró su participación en el Grupo B del Torneo BetPlay II-2026 con un intenso empate en el Francisco Rivera Escobar.",
            contenido: "En una tarde vibrante en el estadio Francisco Rivera Escobar de Palmira, Independiente Valle del Cauca igualó 1-1 ante Envigado F.C. por la última fecha del Grupo B de los cuadrangulares semifinales. El equipo mostró jerarquía durante todo el semestre tras finalizar segundo en la fase todos contra todos, consolidando una base sólida liderada por el capitán argentino Lucas Farías y el defensor Héctor Lisandro Moreyra.",
            fecha: "2026-11-19",
            imagen_url: "https://images.unsplash.com/photo-1518091043644-c1d4457512c6?auto=format&fit=crop&w=1000&q=80"
        },
        {
            id: 2,
            titulo: "Palmira vibra con el proyecto deportivo del Grupo Independiente",
            resumen: "Tras su debut en Yumbo, el club consolida su casa en el Valle del Cauca bajo el modelo de Sociedad Farlay S.A.",
            contenido: "Con el respaldo internacional del Grupo Independiente —propietario también de Independiente del Valle de Ecuador y C.D. Numancia de España— la institución potencia el talento colombiano con figuras como William López y el juvenil Matías Caicedo.",
            fecha: "2026-08-15",
            imagen_url: "https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=1000&q=80"
        }
    ],
    partidos: [
        {
            id: 1,
            rival: "Envigado F.C.",
            condicion: "Local",
            fecha_hora: "2026-11-19T15:30:00-05:00",
            estadio: "Estadio Francisco Rivera Escobar, Palmira",
            competicion: "Torneo BetPlay II-2026 - Cuadrangulares",
            estado: "finalizado",
            goles_ivc: 1,
            goles_rival: 1,
            formacion: "4-3-3",
            titulares: [
                { dorsal: 1, nombre: "S. Montoya", pos: "POR" },
                { dorsal: 2, nombre: "C. Valencia", pos: "DEF" },
                { dorsal: 4, nombre: "H. Moreyra", pos: "DEF" },
                { dorsal: 5, nombre: "J. Rentería", pos: "DEF" },
                { dorsal: 3, nombre: "D. Mina", pos: "DEF" },
                { dorsal: 6, nombre: "K. Arboleda", pos: "MED" },
                { dorsal: 8, nombre: "W. López", pos: "MED" },
                { dorsal: 10, nombre: "M. Caicedo", pos: "MED" },
                { dorsal: 7, nombre: "A. Sinisterra", pos: "DEL" },
                { dorsal: 9, nombre: "L. Farías (C)", pos: "DEL" },
                { dorsal: 11, nombre: "J. Lucumí", pos: "DEL" }
            ],
            suplentes: ["12. L. Quiñones", "14. B. Córdoba", "16. E. Angulo", "19. S. Mosquera", "21. D. Paz"]
        },
        {
            id: 2,
            rival: "Unión Magdalena",
            condicion: "Local",
            fecha_hora: "2027-02-05T16:00:00-05:00",
            estadio: "Estadio Francisco Rivera Escobar, Palmira",
            competicion: "Torneo BetPlay I-2027 - Fecha 1",
            estado: "programado",
            goles_ivc: 0,
            goles_rival: 0,
            formacion: "4-2-3-1",
            titulares: [
                { dorsal: 1, nombre: "S. Montoya", pos: "POR" },
                { dorsal: 2, nombre: "C. Valencia", pos: "DEF" },
                { dorsal: 4, nombre: "H. Moreyra", pos: "DEF" },
                { dorsal: 5, nombre: "J. Rentería", pos: "DEF" },
                { dorsal: 3, nombre: "D. Mina", pos: "DEF" },
                { dorsal: 6, nombre: "K. Arboleda", pos: "MED" },
                { dorsal: 8, nombre: "W. López", pos: "MED" },
                { dorsal: 7, nombre: "A. Sinisterra", pos: "MED" },
                { dorsal: 10, nombre: "M. Caicedo", pos: "MED" },
                { dorsal: 11, nombre: "J. Lucumí", pos: "MED" },
                { dorsal: 9, nombre: "L. Farías (C)", pos: "DEL" }
            ],
            suplentes: ["12. L. Quiñones", "14. B. Córdoba", "16. E. Angulo", "20. M. Ospina"]
        }
    ],
    tabla: [
        { posicion: 1, equipo: "Unión Magdalena", escudo_url: "", pj: 6, pg: 3, pe: 2, pp: 1, gf: 9, gc: 5, pts: 11, es_ivc: false },
        { posicion: 2, equipo: "Independiente Valle del Cauca", escudo_url: "assets/escudo.png", pj: 6, pg: 2, pe: 3, pp: 1, gf: 7, gc: 5, pts: 9, es_ivc: true },
        { posicion: 3, equipo: "Envigado F.C.", escudo_url: "", pj: 6, pg: 2, pe: 2, pp: 2, gf: 6, gc: 7, pts: 8, es_ivc: false },
        { posicion: 4, equipo: "Boca Juniors de Cali", escudo_url: "", pj: 6, pg: 1, pe: 1, pp: 4, gf: 4, gc: 9, pts: 4, es_ivc: false }
    ],
    prendas: [
        {
            id: 1,
            nombre: "Camiseta Oficial Local 2026/27",
            categoria: "Juego",
            precio: 165000,
            tallas: "S, M, L, XL",
            descripcion: "Edición oficial Negro Carbón con detalles en blanco puro y escudo bordado IVC en alta densidad.",
            imagen_url: "https://images.unsplash.com/photo-1580087256394-dc596e1c8f4f?auto=format&fit=crop&w=800&q=80"
        },
        {
            id: 2,
            nombre: "Camiseta Visitante Blanca IVC",
            categoria: "Juego",
            precio: 165000,
            tallas: "S, M, L, XL",
            descripcion: "Diseño minimalista blanco puro con cuello negro en contraste y monograma IVC.",
            imagen_url: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80"
        },
        {
            id: 3,
            nombre: "Chaqueta de Presentación Palmira",
            categoria: "Entrenamiento",
            precio: 210000,
            tallas: "M, L, XL",
            descripcion: "Rompevientos oficial utilizada por el plantel profesional en el Estadio Francisco Rivera Escobar.",
            imagen_url: "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=80"
        }
    ]
};