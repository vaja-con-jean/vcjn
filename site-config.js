const SITE_CONFIG_KEY = "vcj_site_config_v1";

const DEFAULT_SITE_CONFIG = {
    heroTitleLine1: "Hay lugares que te esperan.",
    heroTitleItalic: "Y versiones de ti que esperan descubrirlos.",
    heroDescription: "Desconecta de la rutina, celebra lo que eres y abre espacio para nuevas historias. Diseñamos experiencias con cuidado, emoción y la tranquilidad de saber que estamos contigo.",
    storyTitleLine1: "No se trata solo de llegar.",
    storyTitleItalic: "Se trata de cómo quieres sentirte en el camino.",
    storyDescription: "Queremos que cada escapada sea una oportunidad para desconectar, celebrar o dar vuelta a la página. Por eso combinamos itinerarios propios, proveedores confiables y acompañamiento cercano.",
    storyStatNumber: "24/7",
    storyStatTitle: "Acompañamiento durante tu experiencia",
    missionText: "Convertir tus deseos en viajes inolvidables que combinan excelencia, seguridad y emoción.",
    visionText: "Construir relaciones duraderas basadas en confianza, calidad y satisfacción en cada viaje.",
    contactEmail: "contacto@viajaconjean.com",
    contactNote: "Correo de ejemplo; sustituir por el contacto oficial de la agencia.",
    destinations: [
        {
            kicker: "EUROPA · MAR Y CULTURA",
            title: "Grecia",
            subtitle: "Déjate llevar por el azul del Egeo."
        },
        {
            kicker: "DESCANSO · PLAYA",
            title: "Escapadas tropicales",
            subtitle: ""
        },
        {
            kicker: "CIUDADES · CULTURA",
            title: "París",
            subtitle: ""
        }
    ]
};

function getSiteConfig() {
    try {
        const raw = localStorage.getItem(SITE_CONFIG_KEY);
        if (!raw) return structuredClone(DEFAULT_SITE_CONFIG);
        const parsed = JSON.parse(raw);
        return {
            ...structuredClone(DEFAULT_SITE_CONFIG),
            ...parsed,
            destinations: Array.isArray(parsed.destinations) && parsed.destinations.length === 3
                ? parsed.destinations
                : structuredClone(DEFAULT_SITE_CONFIG.destinations)
        };
    } catch {
        return structuredClone(DEFAULT_SITE_CONFIG);
    }
}

function saveSiteConfig(config) {
    localStorage.setItem(SITE_CONFIG_KEY, JSON.stringify(config));
}

function resetSiteConfig() {
    localStorage.removeItem(SITE_CONFIG_KEY);
    return structuredClone(DEFAULT_SITE_CONFIG);
}