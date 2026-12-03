const QUOTES_KEY = "vcj_cotizaciones_v1";
const VALID_STATUSES = ["Pendiente", "Confirmada", "Cancelada"];

function readQuotes() {
    try {
        const raw = localStorage.getItem(QUOTES_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch (error) {
        console.error("Error al leer cotizaciones:", error);
        return [];
    }
}

function saveQuotes(quotes) {
    try {
        localStorage.setItem(QUOTES_KEY, JSON.stringify(quotes));
    } catch (error) {
        console.error("Error al guardar cotizaciones:", error);
        alert("No se pudo actualizar el estado en el navegador.");
    }
}

function escapeHtml(text) {
    return String(text ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function formatMxn(amount) {
    return "$" + new Intl.NumberFormat("es-MX", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(Number(amount) || 0);
}

function toMxn(quote) {
    const amount = Number(quote.total) || 0;
    const rate = Number(quote.exchangeRate) || 18;
    return quote.currency === "USD" ? amount * rate : amount;
}

function normalizeStatus(status) {
    return VALID_STATUSES.includes(status) ? status : "Pendiente";
}

function getStatusBadgeClass(status) {
    const normalized = normalizeStatus(status).toLowerCase();
    return `badge badge-${normalized}`;
}

function buildStatusSelect(quoteId, currentStatus) {
    const active = normalizeStatus(currentStatus);
    const options = VALID_STATUSES
        .map(
            (st) =>
                `<option value="${st}" ${st === active ? "selected" : ""}>${st}</option>`
        )
        .join("");

    return `
        <select
            class="status-select"
            data-status-id="${escapeHtml(quoteId)}"
            aria-label="Cambiar estado de cotización"
        >
            ${options}
        </select>
    `;
}

function updateQuoteStatus(quoteId, newStatus) {
    const quotes = readQuotes();
    const idx = quotes.findIndex((q) => String(q.id) === String(quoteId));
    if (idx === -1) return;

    quotes[idx].status = normalizeStatus(newStatus);
    quotes[idx].updatedAt = new Date().toISOString();
    saveQuotes(quotes);
    refreshAll(quotes);
}

function renderDashboardStats(quotes) {
    const confirmed = quotes.filter((q) => normalizeStatus(q.status) === "Confirmada");

    const statQuotes = document.getElementById("statQuotes");
    const statReservations = document.getElementById("statReservations");
    const statClients = document.getElementById("statClients");
    const statRevenue = document.getElementById("statRevenue");
    const statRevenueLabel = document.getElementById("statRevenueLabel");

    if (statQuotes) {
        statQuotes.textContent = String(quotes.length);
    }

    if (statReservations) {
        statReservations.textContent = String(confirmed.length);
    }

    if (statClients) {
        const uniqueClients = new Set(
            quotes
                .map((q) => (q.clientName || "").trim().toLowerCase())
                .filter(Boolean)
        );
        statClients.textContent = String(uniqueClients.size);
    }

    if (statRevenue) {
        const baseForRevenue = confirmed.length > 0 ? confirmed : quotes;
        const totalMxn = baseForRevenue.reduce((sum, q) => sum + toMxn(q), 0);
        statRevenue.textContent = formatMxn(totalMxn);

        if (statRevenueLabel) {
            statRevenueLabel.textContent =
                confirmed.length > 0
                    ? "Ingresos confirmados (MXN)"
                    : "Total cotizado (MXN)";
        }
    }
}

function renderRecentActivity(quotes) {
    const recentActivity = document.getElementById("recentActivity");
    if (!recentActivity) return;

    if (quotes.length === 0) {
        recentActivity.classList.add("empty");
        recentActivity.innerHTML = `
            <h4>Aún no hay actividad</h4>
            <p>Aquí aparecerán tus cotizaciones, clientes y reservaciones.</p>
        `;
        return;
    }

    recentActivity.classList.remove("empty");
    const latest = quotes.slice(0, 6);

    recentActivity.innerHTML = latest
        .map((q) => {
            const amount = Number(q.total) || 0;
            const formattedAmount = new Intl.NumberFormat("es-MX", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }).format(amount);
            const currencyLabel = q.currency === "USD" ? "USD $" : "$";
            const statusLabel = normalizeStatus(q.status);

            return `
                <div class="activity-item">
                    <div>
                        <div class="activity-meta">
                            <strong>${escapeHtml(q.quoteNumber || "Sin folio")}</strong>
                            <span>·</span>
                            <span>${escapeHtml(q.clientName || "Cliente sin nombre")}</span>
                            <span class="${getStatusBadgeClass(statusLabel)}">${escapeHtml(
                statusLabel
            )}</span>
                        </div>
                        <div>${escapeHtml(
                            q.destination || "Destino por definir"
                        )} · ${currencyLabel}${formattedAmount}</div>
                    </div>
                    <div class="activity-controls">
                        ${buildStatusSelect(q.id, statusLabel)}
                        <a href="cotizaciones.html">Abrir →</a>
                    </div>
                </div>
            `;
        })
        .join("");
}

function renderReservations(quotes, filterText = "") {
    const container = document.getElementById("reservationsList");
    if (!container) return;

    const query = filterText.trim().toLowerCase();
    const confirmed = quotes.filter((q) => {
        if (normalizeStatus(q.status) !== "Confirmada") return false;
        if (!query) return true;
        return (
            String(q.quoteNumber || "").toLowerCase().includes(query) ||
            String(q.clientName || "").toLowerCase().includes(query) ||
            String(q.destination || "").toLowerCase().includes(query)
        );
    });

    if (confirmed.length === 0) {
        container.classList.add("empty");
        container.innerHTML = query
            ? `
                <h4>Sin resultados</h4>
                <p>No hay reservaciones confirmadas que coincidan con "${escapeHtml(filterText)}".</p>
            `
            : `
                <h4>Aún no hay reservaciones confirmadas</h4>
                <p>Cambia el estado de una cotización a "Confirmada" para verla aquí.</p>
            `;
        return;
    }

    container.classList.remove("empty");
    container.innerHTML = confirmed
        .map((q) => {
            const fechaTexto =
                q.departure && q.returnDate
                    ? `${q.departure} → ${q.returnDate}`
                    : q.departure || "Fechas por definir";

            return `
                <div class="activity-item">
                    <div>
                        <div class="activity-meta">
                            <strong>${escapeHtml(q.quoteNumber || "Sin folio")}</strong>
                            <span>·</span>
                            <span>${escapeHtml(q.clientName || "Cliente sin nombre")}</span>
                            <span class="badge badge-confirmada">Confirmada</span>
                        </div>
                        <div>${escapeHtml(
                            q.destination || "Destino por definir"
                        )} · ${escapeHtml(fechaTexto)} · ${formatMxn(toMxn(q))}</div>
                    </div>
                    <div class="activity-controls">
                        ${buildStatusSelect(q.id, "Confirmada")}
                        <a href="cotizaciones.html">Gestionar →</a>
                    </div>
                </div>
            `;
        })
        .join("");
}

function renderClients(quotes, filterText = "") {
    const container = document.getElementById("clientsList");
    if (!container) return;

    const map = new Map();
    quotes.forEach((q) => {
        const rawName = (q.clientName || "").trim();
        if (!rawName) return;
        const key = rawName.toLowerCase();

        if (!map.has(key)) {
            map.set(key, {
                name: rawName,
                email: (q.clientEmail || "").trim(),
                phone: (q.clientPhone || "").trim(),
                quotesCount: 1,
                confirmedCount: normalizeStatus(q.status) === "Confirmada" ? 1 : 0,
                lastDestination: (q.destination || "Por definir").trim()
            });
        } else {
            const current = map.get(key);
            current.quotesCount += 1;
            if (normalizeStatus(q.status) === "Confirmada") {
                current.confirmedCount += 1;
            }
            if (q.clientEmail) current.email = q.clientEmail.trim();
            if (q.clientPhone) current.phone = q.clientPhone.trim();
            if (q.destination) current.lastDestination = q.destination.trim();
        }
    });

    const query = filterText.trim().toLowerCase();
    const clients = Array.from(map.values()).filter((c) => {
        if (!query) return true;
        return (
            c.name.toLowerCase().includes(query) ||
            c.email.toLowerCase().includes(query) ||
            c.phone.toLowerCase().includes(query) ||
            c.lastDestination.toLowerCase().includes(query)
        );
    });

    if (clients.length === 0) {
        container.classList.add("empty");
        container.innerHTML = query
            ? `
                <h4>Sin coincidencias</h4>
                <p>No se encontraron clientes con "${escapeHtml(filterText)}".</p>
            `
            : `
                <h4>Aún no hay clientes registrados</h4>
                <p>Los clientes que agregues en tus cotizaciones aparecerán aquí.</p>
            `;
        return;
    }

    container.classList.remove("empty");
    container.innerHTML = clients
        .map((c) => {
            const contactInfo = [c.email, c.phone].filter(Boolean).join(" · ") || "Sin contacto";
            const statusBadge =
                c.confirmedCount > 0
                    ? `<span class="badge badge-confirmada">${c.confirmedCount} confirmada(s)</span>`
                    : `<span class="badge badge-pendiente">${c.quotesCount} cotización(es)</span>`;

            return `
                <div class="activity-item">
                    <div>
                        <div class="activity-meta">
                            <strong>${escapeHtml(c.name)}</strong>
                            ${statusBadge}
                        </div>
                        <div>${escapeHtml(contactInfo)} · Último destino: ${escapeHtml(
                c.lastDestination
            )}</div>
                    </div>
                    <a href="cotizaciones.html">Nueva cotización →</a>
                </div>
            `;
        })
        .join("");
}

const VIEW_META = {
    dashboard: {
        heading: "Panel de control",
        sectionId: "view-dashboard"
    },
    reservations: {
        heading: "Reservaciones",
        sectionId: "view-reservations"
    },
    clients: {
        heading: "Clientes",
        sectionId: "view-clients"
    },
    trips: {
        heading: "Viajes",
        sectionId: "view-placeholder",
        title: "Catálogo y seguimiento de viajes",
        subtitle: "Próximamente",
        desc: "Aquí podrás organizar itinerarios y paquetes recurrentes de Viaja con Jean."
    },
    docs: {
        heading: "Documentos",
        sectionId: "view-placeholder",
        title: "Documentos y propuestas PDF",
        subtitle: "Gestión desde cotizaciones",
        desc: "Genera y exporta tus propuestas en PDF directamente desde el centro de cotizaciones."
    },
    users: {
        heading: "Usuarios",
        sectionId: "view-placeholder",
        title: "Equipo y accesos",
        subtitle: "Próximamente",
        desc: "Administra los perfiles del equipo de atención de la agencia."
    },
    settings: {
        heading: "Configuración",
        sectionId: "view-placeholder",
        title: "Ajustes generales del panel",
        subtitle: "Tipo de cambio y marca",
        desc: "Puedes editar el tipo de cambio en cada cotización o personalizar el inicio del sitio público."
    }
};

function switchView(viewName) {
    const meta = VIEW_META[viewName] || VIEW_META.dashboard;

    const headingEl = document.getElementById("pageHeading");
    if (headingEl) headingEl.textContent = meta.heading;

    ["view-dashboard", "view-reservations", "view-clients", "view-placeholder"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.hidden = id !== meta.sectionId;
    });

    if (meta.sectionId === "view-placeholder") {
        const t = document.getElementById("placeholderTitle");
        const s = document.getElementById("placeholderSubtitle");
        const d = document.getElementById("placeholderDesc");
        if (t) t.textContent = meta.title;
        if (s) s.textContent = meta.subtitle;
        if (d) d.textContent = meta.desc;
    }

    document.querySelectorAll("aside.sidebar nav a[data-view]").forEach((link) => {
        link.classList.toggle("active", link.dataset.view === viewName);
    });
}

function refreshAll(quotes = readQuotes()) {
    const resFilter = document.getElementById("searchReservations")?.value || "";
    const cliFilter = document.getElementById("searchClients")?.value || "";

    renderDashboardStats(quotes);
    renderRecentActivity(quotes);
    renderReservations(quotes, resFilter);
    renderClients(quotes, cliFilter);
}

function bindEvents() {
    document.querySelectorAll("aside.sidebar nav a[data-view]").forEach((link) => {
        link.addEventListener("click", (e) => {
            e.preventDefault();
            switchView(link.dataset.view);
        });
    });

    document.getElementById("searchReservations")?.addEventListener("input", (e) => {
        renderReservations(readQuotes(), e.target.value);
    });

    document.getElementById("searchClients")?.addEventListener("input", (e) => {
        renderClients(readQuotes(), e.target.value);
    });

    document.querySelector(".content")?.addEventListener("change", (e) => {
        const select = e.target.closest("select[data-status-id]");
        if (!select) return;
        updateQuoteStatus(select.dataset.statusId, select.value);
    });
}

function initAdmin() {
    refreshAll();
    bindEvents();
}

document.addEventListener("DOMContentLoaded", initAdmin);