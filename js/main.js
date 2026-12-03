(function () {
    "use strict";

    function initScrollProgress() {
        const bar = document.getElementById("scrollProgress");
        const header = document.getElementById("siteHeader");

        function onScroll() {
            const scrollTop = window.scrollY || document.documentElement.scrollTop;
            const docHeight =
                document.documentElement.scrollHeight - document.documentElement.clientHeight;
            const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;

            if (bar) bar.style.width = pct + "%";
            if (header) header.classList.toggle("is-scrolled", scrollTop > 24);
        }

        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();
    }

    function initRevealAnimations() {
        const items = Array.from(document.querySelectorAll("[data-reveal]"));
        if (!items.length) return;

        items.forEach((el, idx) => {
            const delay = (idx % 3) * 90;
            el.style.setProperty("--reveal-delay", `${delay}ms`);
        });

        if (!("IntersectionObserver" in window)) {
            items.forEach((el) => el.classList.add("is-visible"));
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("is-visible");
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
        );

        items.forEach((el) => observer.observe(el));
    }

    function initCounters() {
        const counters = document.querySelectorAll("[data-count]");
        if (!counters.length || !("IntersectionObserver" in window)) return;

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    const el = entry.target;
                    const target = parseFloat(el.dataset.count) || 0;
                    const suffix = el.dataset.suffix || "";
                    const duration = 900;
                    const start = performance.now();

                    function step(now) {
                        const progress = Math.min(1, (now - start) / duration);
                        const eased = 1 - Math.pow(1 - progress, 3);
                        const current = Math.round(eased * target);
                        el.textContent = current + suffix;
                        if (progress < 1) requestAnimationFrame(step);
                    }

                    requestAnimationFrame(step);
                    observer.unobserve(el);
                });
            },
            { threshold: 0.4 }
        );

        counters.forEach((el) => observer.observe(el));
    }

    function initQuickPlanner() {
        const form = document.getElementById("quickPlannerForm");
        const feedback = document.getElementById("plannerFeedback");
        if (!form) return;

        form.addEventListener("submit", (e) => {
            e.preventDefault();
            const style = document.getElementById("plannerStyle")?.value || "";
            const region = document.getElementById("plannerRegion")?.value.trim() || "Por definir";
            const season = document.getElementById("plannerSeason")?.value || "";

            const contactLink = document.querySelector("[data-site-contact-link]");
            const emailText =
                document.querySelector("[data-site-contact-email]")?.textContent.trim() ||
                "contacto@viajaconjean.com";

            const subject = encodeURIComponent(`Consulta de viaje: ${region}`);
            const body = encodeURIComponent(
                `Hola Viaja con Jean, me gustaría recibir información:\n- Estilo: ${style}\n- Destino/Región: ${region}\n- Época estimada: ${season}`
            );

            if (contactLink) {
                contactLink.href = `mailto:${emailText}?subject=${subject}&body=${body}`;
            }

            if (feedback) {
                feedback.textContent = `Listo: preparamos tu consulta para "${region}" (${style} · ${season}). Haz clic en "Solicitar información" o continúa a contacto.`;
            }

            document.getElementById("contacto")?.scrollIntoView({ behavior: "smooth" });
        });
    }

    function initFaqAccordion() {
        const triggers = document.querySelectorAll(".faq-trigger");
        triggers.forEach((btn) => {
            btn.addEventListener("click", () => {
                const item = btn.closest(".faq-item");
                if (!item) return;
                const willOpen = !item.classList.contains("is-open");

                document.querySelectorAll(".faq-item.is-open").forEach((openItem) => {
                    if (openItem !== item) {
                        openItem.classList.remove("is-open");
                        openItem.querySelector(".faq-trigger")?.setAttribute("aria-expanded", "false");
                    }
                });

                item.classList.toggle("is-open", willOpen);
                btn.setAttribute("aria-expanded", String(willOpen));
            });
        });
    }

    function initYear() {
        const yearEl = document.getElementById("year");
        if (yearEl) yearEl.textContent = String(new Date().getFullYear());
    }

    document.addEventListener("DOMContentLoaded", () => {
        initScrollProgress();
        initRevealAnimations();
        initCounters();
        initQuickPlanner();
        initFaqAccordion();
        initYear();
    });
})();