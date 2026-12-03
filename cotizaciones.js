(function () {
    "use strict";

    const STORAGE_KEY = "vcj_cotizaciones_v1";

    const state = {
        quotes: [],
        editingId: null,
        services: [{ name: "Hospedaje y vuelos", qty: 1, price: 0 }]
    };

    const $ = (id) => document.getElementById(id);

    function escapeHtml(str) {
        return String(str ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function loadQuotes() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            state.quotes = raw ? JSON.parse(raw) : [];
        } catch (err) {
            console.error("Error leyendo localStorage:", err);
            state.quotes = [];
        }
    }

    function persistQuotes() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state.quotes));
        } catch (err) {
            alert("No se pudo guardar en el navegador: " + err.message);
        }
    }

    function generateNextFolio() {
        const nums = state.quotes
            .map((q) => parseInt(String(q.quoteNumber || "").replace(/\D+/g, ""), 10))
            .filter((n) => !Number.isNaN(n));
        const next = (nums.length ? Math.max(...nums) : 0) + 1;
        return `VCJ-${String(next).padStart(3, "0")}`;
    }

    function formatMoney(amount, currency = "MXN") {
        const safe = Number.isFinite(amount) ? amount : 0;
        const formatted = new Intl.NumberFormat("es-MX", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(safe);
        return currency === "USD" ? `USD $${formatted}` : `$${formatted}`;
    }

    function formatDateRange(startStr, endStr) {
        if (!startStr && !endStr) return "Por definir";
        const opts = { day: "2-digit", month: "short", year: "numeric" };
        const fmt = (d) => {
            if (!d) return "";
            const parts = d.split("-").map(Number);
            if (parts.length !== 3) return d;
            return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString("es-MX", opts);
        };
        if (startStr && endStr) return `${fmt(startStr)} — ${fmt(endStr)}`;
        return startStr ? `Salida: ${fmt(startStr)}` : `Regreso: ${fmt(endStr)}`;
    }

    function calculateTotals() {
        const subtotal = state.services.reduce((acc, s) => {
            const qty = parseFloat(s.qty) || 0;
            const price = parseFloat(s.price) || 0;
            return acc + qty * price;
        }, 0);

        const taxInput = $("taxRate");
        const taxPct = Math.max(0, parseFloat(taxInput ? taxInput.value : 0) || 0);
        const tax = subtotal * (taxPct / 100);
        const total = subtotal + tax;

        return { subtotal, tax, total };
    }

    function renderServiceInputs() {
        const container = $("servicesContainer");
        if (!container) return;

        container.innerHTML = "";

        state.services.forEach((srv, index) => {
            const row = document.createElement("div");
            row.className = "service-row";
            row.innerHTML = `
                <input
                    type="text"
                    class="srv-name"
                    placeholder="Concepto (ej. Vuelo redondo, Hotel)"
                    value="${escapeHtml(srv.name)}"
                >
                <input
                    type="number"
                    class="srv-qty"
                    min="1"
                    step="1"
                    value="${srv.qty}"
                >
                <input
                    type="number"
                    class="srv-price"
                    min="0"
                    step="0.01"
                    value="${srv.price}"
                >
                <button
                    type="button"
                    class="remove-service"
                    ${state.services.length === 1 ? "disabled" : ""}
                >✕</button>
            `;

            row.querySelector(".srv-name").addEventListener("input", (e) => {
                state.services[index].name = e.target.value;
                updatePreview();
            });

            row.querySelector(".srv-qty").addEventListener("input", (e) => {
                state.services[index].qty = Math.max(1, parseFloat(e.target.value) || 1);
                updatePreview();
            });

            row.querySelector(".srv-price").addEventListener("input", (e) => {
                state.services[index].price = Math.max(0, parseFloat(e.target.value) || 0);
                updatePreview();
            });

            row.querySelector(".remove-service").addEventListener("click", () => {
                if (state.services.length > 1) {
                    state.services.splice(index, 1);
                    renderServiceInputs();
                    updatePreview();
                }
            });

            container.appendChild(row);
        });
    }

    function setText(id, value) {
        const el = $(id);
        if (el) el.textContent = value;
    }

    function updatePreview() {
        const currencyEl = $("currency");
        const rateEl = $("exchangeRate");
        const clientEl = $("clientName");
        const destEl = $("destination");
        const adultsEl = $("adults");
        const childrenEl = $("children");

        const currency = currencyEl ? currencyEl.value : "MXN";
        const rate = Math.max(0.01, parseFloat(rateEl ? rateEl.value : 18) || 18);
        const client = clientEl ? clientEl.value.trim() : "";
        const destination = destEl ? destEl.value.trim() : "";
        const adults = Math.max(0, parseInt(adultsEl ? adultsEl.value : 2, 10) || 0);
        const children = Math.max(0, parseInt(childrenEl ? childrenEl.value : 0, 10) || 0);

        const folio = $("quoteNumber")?.value.trim() || "VCJ-001";
        setText("previewNumber", folio);
        setText("previewDestination", destination || "Tu próximo destino");
        setText(
            "previewGreeting",
            client
                ? `Hola ${client}, hemos preparado esta propuesta especialmente para ti.`
                : "Hemos preparado esta propuesta especialmente para ti."
        );

        setText("previewClient", client || "Nombre del cliente");
        setText("previewEmail", $("clientEmail")?.value.trim() || "Correo electrónico");
        setText("previewPhone", $("clientPhone")?.value.trim() || "Teléfono");

        setText(
            "previewDates",
            formatDateRange($("departure")?.value || "", $("returnDate")?.value || "")
        );
        setText(
            "previewPassengers",
            `${adults} ${adults === 1 ? "adulto" : "adultos"} · ${children} ${children === 1 ? "menor" : "menores"}`
        );

        const tbody = $("previewServices");
        if (tbody) {
            tbody.innerHTML = "";
            state.services.forEach((srv) => {
                const qty = parseFloat(srv.qty) || 0;
                const price = parseFloat(srv.price) || 0;
                const tr = document.createElement("tr");
                tr.innerHTML = `
                    <td>${escapeHtml(srv.name.trim() || "Servicio de viaje")}</td>
                    <td>${qty}</td>
                    <td>${formatMoney(price, currency)}</td>
                    <td>${formatMoney(qty * price, currency)}</td>
                `;
                tbody.appendChild(tr);
            });
        }

        const { subtotal, tax, total } = calculateTotals();
        setText("previewSubtotal", formatMoney(subtotal, currency));
        setText("previewTax", formatMoney(tax, currency));
        setText("previewTotal", formatMoney(total, currency));

        if (currency === "MXN") {
            setText("previewCurrency", "Precios expresados en Pesos Mexicanos (MXN)");
            const usdEquiv = total / rate;
            setText(
                "previewEquivalent",
                `Equivalente aproximado: USD $${new Intl.NumberFormat("es-MX", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                }).format(usdEquiv)} (T.C. $${rate.toFixed(2)} MXN)`
            );
        } else {
            setText("previewCurrency", "Precios expresados en Dólares Estadounidenses (USD)");
            const mxnEquiv = total * rate;
            setText(
                "previewEquivalent",
                `Equivalente aproximado: $${new Intl.NumberFormat("es-MX", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                }).format(mxnEquiv)} MXN (T.C. $${rate.toFixed(2)} MXN)`
            );
        }

        setText("previewValidity", $("validity")?.value.trim() || "7 días naturales");
        setText("previewNotes", $("notes")?.value.trim() || "Las observaciones de tu viaje aparecerán aquí.");
        setText("previewPayment", $("paymentTerms")?.value.trim() || "Consulta las condiciones de pago con tu asesor.");
    }

    function getFormData() {
        const { subtotal, tax, total } = calculateTotals();
        return {
            id: state.editingId || `quote_${Date.now()}`,
            quoteNumber: $("quoteNumber")?.value.trim() || generateNextFolio(),
            clientName: $("clientName")?.value.trim() || "",
            clientEmail: $("clientEmail")?.value.trim() || "",
            clientPhone: $("clientPhone")?.value.trim() || "",
            destination: $("destination")?.value.trim() || "",
            departure: $("departure")?.value || "",
            returnDate: $("returnDate")?.value || "",
            adults: parseInt($("adults")?.value || "0", 10) || 0,
            children: parseInt($("children")?.value || "0", 10) || 0,
            currency: $("currency")?.value || "MXN",
            exchangeRate: parseFloat($("exchangeRate")?.value || "18") || 18,
            services: state.services.map((s) => ({ ...s })),
            taxRate: parseFloat($("taxRate")?.value || "0") || 0,
            subtotal,
            tax,
            total,
            validity: $("validity")?.value.trim() || "7 días naturales",
            notes: $("notes")?.value.trim() || "",
            paymentTerms: $("paymentTerms")?.value.trim() || "",
            updatedAt: new Date().toISOString()
        };
    }

    function saveQuote() {
        const quote = getFormData();
        if (!quote.clientName && !quote.destination) {
            alert("Ingresa al menos el nombre del cliente o el destino antes de guardar.");
            return;
        }

        const idx = state.quotes.findIndex((q) => q.id === quote.id);
        if (idx >= 0) {
            state.quotes[idx] = quote;
        } else {
            state.quotes.unshift(quote);
        }

        state.editingId = quote.id;
        persistQuotes();
        renderHistory($("searchQuotes")?.value || "");
        updatePreview();
        alert(`Cotización ${quote.quoteNumber} guardada correctamente (Total guardadas: ${state.quotes.length}).`);
    }

    function loadQuoteIntoForm(id) {
        const found = state.quotes.find((q) => q.id === id);
        if (!found) return;

        state.editingId = found.id;
        if ($("quoteNumber")) $("quoteNumber").value = found.quoteNumber || "";
        if ($("clientName")) $("clientName").value = found.clientName || "";
        if ($("clientEmail")) $("clientEmail").value = found.clientEmail || "";
        if ($("clientPhone")) $("clientPhone").value = found.clientPhone || "";
        if ($("destination")) $("destination").value = found.destination || "";
        if ($("departure")) $("departure").value = found.departure || "";
        if ($("returnDate")) $("returnDate").value = found.returnDate || "";
        if ($("adults")) $("adults").value = found.adults ?? 2;
        if ($("children")) $("children").value = found.children ?? 0;
        if ($("currency")) $("currency").value = found.currency || "MXN";
        if ($("exchangeRate")) $("exchangeRate").value = found.exchangeRate ?? 18;
        if ($("taxRate")) $("taxRate").value = found.taxRate ?? 0;
        if ($("validity")) $("validity").value = found.validity || "7 días naturales";
        if ($("notes")) $("notes").value = found.notes || "";
        if ($("paymentTerms")) $("paymentTerms").value = found.paymentTerms || "";

        state.services =
            Array.isArray(found.services) && found.services.length
                ? found.services.map((s) => ({ ...s }))
                : [{ name: "Servicio de viaje", qty: 1, price: 0 }];

        renderServiceInputs();
        updatePreview();
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function deleteQuote(id) {
        const quote = state.quotes.find((q) => q.id === id);
        if (!quote) return;
        if (!confirm(`¿Eliminar la cotización ${quote.quoteNumber}?`)) return;

        state.quotes = state.quotes.filter((q) => q.id !== id);
        if (state.editingId === id) {
            resetForm();
        } else {
            persistQuotes();
            renderHistory($("searchQuotes")?.value || "");
        }
    }

    function resetForm() {
        state.editingId = null;
        if ($("quoteNumber")) $("quoteNumber").value = generateNextFolio();
        if ($("clientName")) $("clientName").value = "";
        if ($("clientEmail")) $("clientEmail").value = "";
        if ($("clientPhone")) $("clientPhone").value = "";
        if ($("destination")) $("destination").value = "";
        if ($("departure")) $("departure").value = "";
        if ($("returnDate")) $("returnDate").value = "";
        if ($("adults")) $("adults").value = 2;
        if ($("children")) $("children").value = 0;
        if ($("currency")) $("currency").value = "MXN";
        if ($("exchangeRate")) $("exchangeRate").value = "18.00";
        if ($("taxRate")) $("taxRate").value = "0";
        if ($("validity")) $("validity").value = "7 días naturales";
        if ($("notes")) $("notes").value = "";
        if ($("paymentTerms")) $("paymentTerms").value = "";

        state.services = [{ name: "Hospedaje y vuelos", qty: 1, price: 0 }];
        persistQuotes();
        renderServiceInputs();
        updatePreview();
    }

    function renderHistory(filterText = "") {
        const listEl = $("quotesList");
        if (!listEl) return;

        const query = filterText.trim().toLowerCase();
        const filtered = state.quotes.filter((q) => {
            if (!query) return true;
            return (
                String(q.quoteNumber || "").toLowerCase().includes(query) ||
                String(q.clientName || "").toLowerCase().includes(query) ||
                String(q.destination || "").toLowerCase().includes(query)
            );
        });

        if (!filtered.length) {
            listEl.innerHTML = `<p>${
                query
                    ? "No hay cotizaciones que coincidan con la búsqueda."
                    : "Todavía no hay cotizaciones guardadas."
            }</p>`;
            return;
        }

        listEl.innerHTML = filtered
            .map(
                (q) => `
            <div class="history-item">
                <div class="history-info">
                    <strong>${escapeHtml(q.quoteNumber)} — ${escapeHtml(q.clientName || "Sin cliente")}</strong>
                    <small>${escapeHtml(q.destination || "Destino por definir")} · ${formatMoney(
                    q.total || 0,
                    q.currency || "MXN"
                )}</small>
                </div>
                <div class="history-buttons">
                    <button type="button" data-action="edit" data-id="${escapeHtml(q.id)}">Editar</button>
                    <button type="button" data-action="delete" data-id="${escapeHtml(q.id)}">Eliminar</button>
                </div>
            </div>
        `
            )
            .join("");
    }

    function bindEvents() {
        $("addService")?.addEventListener("click", () => {
            state.services.push({ name: "", qty: 1, price: 0 });
            renderServiceInputs();
            updatePreview();
        });

        $("updatePreview")?.addEventListener("click", updatePreview);
        $("saveQuote")?.addEventListener("click", saveQuote);
        $("newQuote")?.addEventListener("click", resetForm);

        $("goToHistory")?.addEventListener("click", () => {
            $("quoteHistory")?.scrollIntoView({ behavior: "smooth" });
        });

        $("searchQuotes")?.addEventListener("input", (e) => {
            renderHistory(e.target.value);
        });

        $("quotesList")?.addEventListener("click", (e) => {
            const btn = e.target.closest("button[data-action]");
            if (!btn) return;
            const { action, id } = btn.dataset;
            if (action === "edit") loadQuoteIntoForm(id);
            if (action === "delete") deleteQuote(id);
        });

        $("printPDF")?.addEventListener("click", () => {
            updatePreview();
            setTimeout(() => window.print(), 50);
        });

        const formSection = document.querySelector(".editor-form");
        if (formSection) {
            formSection.addEventListener("input", updatePreview);
            formSection.addEventListener("change", updatePreview);
        }
    }

    function init() {
        try {
            loadQuotes();
            if ($("quoteNumber") && !$("quoteNumber").value) {
                $("quoteNumber").value = generateNextFolio();
            }
            renderServiceInputs();
            renderHistory();
            updatePreview();
            bindEvents();
        } catch (err) {
            console.error("Error inicializando cotizaciones:", err);
            alert("Error en cotizaciones.js: " + err.message);
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();