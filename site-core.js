(() => {
  "use strict";

  /* 0. Safe in-page anchor navigation (prevents <base href> reload in preview iframes) */
  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[href]");
    if (!link) return;

    const rawHref = link.getAttribute("href") || "";

    if (rawHref.startsWith("#")) {
      event.preventDefault();

      const drawerEl = document.querySelector("[data-mobile-drawer]");
      const triggerEl = document.querySelector("[data-menu-open]");
      if (drawerEl && !drawerEl.hidden) {
        drawerEl.hidden = true;
        if (triggerEl) triggerEl.setAttribute("aria-expanded", "false");
      }

      const behavior = prefersReducedMotion() ? "auto" : "smooth";
      if (rawHref === "#" || rawHref === "#top") {
        window.scrollTo({ top: 0, behavior });
        return;
      }

      const targetId = decodeURIComponent(rawHref.slice(1));
      const target = document.getElementById(targetId);
      if (target) {
        target.scrollIntoView({ behavior, block: "start" });
        if (
          target.matches("input, select, textarea, button, a, [tabindex]") ||
          link.classList.contains("skip-link")
        ) {
          if (!target.hasAttribute("tabindex") && !target.matches("input, select, textarea, button, a")) {
            target.setAttribute("tabindex", "-1");
          }
          target.focus({ preventScroll: true });
        }
      }
      return;
    }

    if (rawHref === "index.html" || rawHref === "./index.html") {
      try {
        if (
          window.parent &&
          window.parent !== window &&
          window.parent.document &&
          window.parent.document.querySelector("[data-preview-frame]")
        ) {
          event.preventDefault();
          const portalCards = window.parent.document.getElementById("variantes-p4");
          if (portalCards) {
            portalCards.scrollIntoView({
              behavior: prefersReducedMotion() ? "auto" : "smooth",
              block: "start"
            });
          } else {
            window.parent.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
          }
        }
      } catch {
        /* Cross-origin parent: allow default navigation */
      }
    }
  });

  /* 1. Header scroll state */
  const header = document.querySelector("[data-site-header]");
  if (header) {
    const syncHeader = () => {
      header.classList.toggle("is-scrolled", window.scrollY > 24);
    };
    syncHeader();
    window.addEventListener("scroll", syncHeader, { passive: true });
  }

  /* 2. Mobile drawer navigation */
  const menuTrigger = document.querySelector("[data-menu-open]");
  const drawer = document.querySelector("[data-mobile-drawer]");
  const closeTriggers = document.querySelectorAll("[data-menu-close]");

  if (menuTrigger && drawer) {
    const closeDrawer = () => {
      drawer.hidden = true;
      menuTrigger.setAttribute("aria-expanded", "false");
      menuTrigger.focus();
    };

    const openDrawer = () => {
      drawer.hidden = false;
      menuTrigger.setAttribute("aria-expanded", "true");
      const firstControl = drawer.querySelector("button, a");
      if (firstControl) firstControl.focus();
    };

    menuTrigger.addEventListener("click", () => {
      if (drawer.hidden) openDrawer();
      else closeDrawer();
    });

    closeTriggers.forEach((btn) => {
      btn.addEventListener("click", closeDrawer);
    });

    drawer.addEventListener("click", (event) => {
      if (event.target === drawer) closeDrawer();
    });

    drawer.querySelectorAll("a[href^='#']").forEach((link) => {
      link.addEventListener("click", () => {
        drawer.hidden = true;
        menuTrigger.setAttribute("aria-expanded", "false");
      });
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !drawer.hidden) closeDrawer();
    });
  }

  /* 3. Interactive Paint Finish Tabs */
  document.querySelectorAll("[data-tabs]").forEach((root) => {
    const tabs = Array.from(root.querySelectorAll('[role="tab"]'));
    const panels = Array.from(root.querySelectorAll('[role="tabpanel"]'));

    const activate = (nextTab) => {
      const targetId = nextTab.getAttribute("aria-controls");
      tabs.forEach((tab) => {
        const selected = tab === nextTab;
        tab.setAttribute("aria-selected", selected ? "true" : "false");
        tab.tabIndex = selected ? 0 : -1;
      });
      panels.forEach((panel) => {
        panel.hidden = panel.id !== targetId;
      });
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => activate(tab));
      tab.addEventListener("keydown", (event) => {
        if (event.key === "ArrowRight") {
          event.preventDefault();
          const next = tabs[(index + 1) % tabs.length];
          activate(next);
          next.focus();
        } else if (event.key === "ArrowLeft") {
          event.preventDefault();
          const prev = tabs[(index - 1 + tabs.length) % tabs.length];
          activate(prev);
          prev.focus();
        }
      });
    });
  });

  /* 4. Interactive Before / After Slider */
  document.querySelectorAll("[data-ba-slider]").forEach((slider) => {
    const range = slider.querySelector(".ba-range");
    if (!range) return;

    const update = (val) => {
      const clamped = Math.max(5, Math.min(95, Number(val) || 50));
      slider.style.setProperty("--pos", `${clamped}%`);
      range.value = String(clamped);
      range.setAttribute("aria-valuetext", `${clamped} % avant, ${100 - clamped} % après`);
    };

    update(range.value || 50);
    range.addEventListener("input", () => update(range.value));
    range.addEventListener("change", () => update(range.value));
  });

  /* 5. Interactive FAQ Accordion */
  document.querySelectorAll("[data-faq]").forEach((faqRoot) => {
    const triggers = Array.from(faqRoot.querySelectorAll(".faq-trigger"));
    triggers.forEach((trigger) => {
      trigger.addEventListener("click", () => {
        const expanded = trigger.getAttribute("aria-expanded") === "true";
        const panelId = trigger.getAttribute("aria-controls");
        const panel = panelId ? document.getElementById(panelId) : null;
        if (!panel) return;
        trigger.setAttribute("aria-expanded", expanded ? "false" : "true");
        panel.hidden = expanded;
      });
    });
  });

  /* 6. Interactive Quote Form with Blur Validation & Simulated Confirmation */
  const form = document.querySelector("[data-quote-form]");
  if (form) {
    const errorSummary = form.querySelector("[data-error-summary]");
    const errorList = form.querySelector("[data-error-list]");
    const submitBtn = form.querySelector("[data-submit-btn]");
    const successBox = document.querySelector("[data-quote-success]");
    const successMeta = document.querySelector("[data-quote-summary]");
    const resetBtn = document.querySelector("[data-quote-reset]");
    const fileInput = form.querySelector('input[type="file"]');
    const fileListEl = form.querySelector("[data-file-list]");

    let selectedFiles = [];

    const renderFiles = () => {
      if (!fileListEl) return;
      fileListEl.innerHTML = "";
      selectedFiles.forEach((file, idx) => {
        const li = document.createElement("li");
        li.className = "file-chip";
        const nameSpan = document.createElement("span");
        nameSpan.textContent = file.name;
        const removeBtn = document.createElement("button");
        removeBtn.type = "button";
        removeBtn.setAttribute("aria-label", `Retirer ${file.name}`);
        removeBtn.textContent = "×";
        removeBtn.addEventListener("click", () => {
          selectedFiles.splice(idx, 1);
          renderFiles();
        });
        li.appendChild(nameSpan);
        li.appendChild(removeBtn);
        fileListEl.appendChild(li);
      });
    };

    if (fileInput) {
      fileInput.addEventListener("change", () => {
        const incoming = Array.from(fileInput.files || []);
        incoming.forEach((file) => {
          if (selectedFiles.length < 5 && !selectedFiles.some((f) => f.name === file.name)) {
            selectedFiles.push(file);
          }
        });
        fileInput.value = "";
        renderFiles();
      });
    }

    const validators = {
      nom: (el) => {
        const v = el.value.trim();
        if (!v) return "Indiquez votre nom ou prénom afin que nous puissions vous rappeler.";
        if (v.length < 2) return "Saisissez au moins 2 caractères pour votre nom.";
        return "";
      },
      telephone: (el) => {
        const digits = el.value.replace(/\D/g, "");
        if (!digits) return "Indiquez votre numéro de téléphone pour un rappel sous 48 h.";
        if (digits.length < 10) return "Le numéro semble incomplet (10 chiffres attendus, ex. 06 52 88 33 63).";
        return "";
      },
      email: (el) => {
        const v = el.value.trim();
        if (!v) return "";
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
          return "Vérifiez le format de votre adresse e-mail (ex. nom@domaine.fr).";
        }
        return "";
      },
      commune: (el) => {
        if (!el.value.trim()) return "Indiquez la commune du chantier (ex. Saint-Julien-en-Genevois, Viry…).";
        return "";
      },
      description: (el) => {
        const v = el.value.trim();
        if (!v) return "Décrivez brièvement les pièces ou travaux souhaités pour préparer votre estimation.";
        if (v.length < 10) return "Ajoutez quelques précisions sur votre projet (pièces, état actuel ou délai).";
        return "";
      }
    };

    const setFieldError = (fieldName, message) => {
      const wrap = form.querySelector(`[data-field="${fieldName}"]`);
      const errEl = form.querySelector(`[data-error-for="${fieldName}"]`);
      if (!wrap || !errEl) return;
      wrap.classList.toggle("is-invalid", Boolean(message));
      errEl.textContent = message;
      errEl.hidden = !message;
    };

    const validateSingle = (name) => {
      const input = form.querySelector(`[name="${name}"]`);
      if (!input || !validators[name]) return "";
      const msg = validators[name](input);
      setFieldError(name, msg);
      return msg;
    };

    Object.keys(validators).forEach((name) => {
      const input = form.querySelector(`[name="${name}"]`);
      if (!input) return;
      input.addEventListener("blur", () => validateSingle(name));
      input.addEventListener("input", () => {
        const wrap = form.querySelector(`[data-field="${name}"]`);
        if (wrap && wrap.classList.contains("is-invalid")) validateSingle(name);
      });
    });

    const serviceBoxes = Array.from(form.querySelectorAll('input[name="prestations"]'));
    serviceBoxes.forEach((cb) => {
      cb.addEventListener("change", () => {
        const anyChecked = serviceBoxes.some((item) => item.checked);
        if (anyChecked) setFieldError("prestations", "");
      });
    });

    const handleSubmission = () => {
      const errors = [];
      ["nom", "telephone", "email", "commune", "description"].forEach((name) => {
        const msg = validateSingle(name);
        if (msg) {
          const input = form.querySelector(`[name="${name}"]`);
          errors.push({ id: input ? input.id : "", message: msg });
        }
      });

      const chosenServices = serviceBoxes.filter((cb) => cb.checked).map((cb) => cb.value);
      if (chosenServices.length === 0) {
        const msg = "Sélectionnez au moins une prestation concernée par votre projet.";
        setFieldError("prestations", msg);
        errors.push({ id: serviceBoxes[0] ? serviceBoxes[0].id : "", message: msg });
      } else {
        setFieldError("prestations", "");
      }

      if (errors.length > 0) {
        if (errorSummary && errorList) {
          errorList.innerHTML = "";
          errors.forEach((err) => {
            const li = document.createElement("li");
            if (err.id) {
              const a = document.createElement("a");
              a.href = `#${err.id}`;
              a.textContent = err.message;
              li.appendChild(a);
            } else {
              li.textContent = err.message;
            }
            errorList.appendChild(li);
          });
          errorSummary.hidden = false;
          errorSummary.focus();
        }
        return;
      }

      if (errorSummary) errorSummary.hidden = true;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.dataset.originalLabel = submitBtn.textContent;
        submitBtn.textContent = "Envoi en cours…";
      }

      window.setTimeout(() => {
        const nom = form.querySelector('[name="nom"]')?.value.trim() || "";
        const tel = form.querySelector('[name="telephone"]')?.value.trim() || "";
        const commune = form.querySelector('[name="commune"]')?.value.trim() || "";
        const surface = form.querySelector('[name="surface"]')?.value.trim() || "Non précisée";
        const periode = form.querySelector('[name="periode"]')?.value.trim() || "À convenir";

        if (successMeta) {
          successMeta.innerHTML = "";
          const rows = [
            `Demandeur : ${nom} (${tel})`,
            `Commune : ${commune}`,
            `Prestations : ${chosenServices.join(", ")}`,
            `Surface / Période : ${surface} · ${periode}`,
            selectedFiles.length ? `Photos jointes : ${selectedFiles.map((f) => f.name).join(", ")}` : "Photos jointes : aucune"
          ];
          rows.forEach((line) => {
            const div = document.createElement("div");
            div.textContent = line;
            successMeta.appendChild(div);
          });
        }

        form.hidden = true;
        if (successBox) {
          successBox.hidden = false;
          successBox.focus();
        }
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = submitBtn.dataset.originalLabel || "Envoyer ma demande de devis";
        }
      }, 360);
    };

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      handleSubmission();
    });

    if (submitBtn) {
      submitBtn.addEventListener("click", (event) => {
        if (submitBtn.type === "button") {
          event.preventDefault();
          handleSubmission();
        }
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        form.reset();
        selectedFiles = [];
        renderFiles();
        ["nom", "telephone", "email", "commune", "prestations", "description"].forEach((k) => setFieldError(k, ""));
        if (errorSummary) errorSummary.hidden = true;
        if (successBox) successBox.hidden = true;
        form.hidden = false;
        const firstInput = form.querySelector('[name="nom"]');
        if (firstInput) firstInput.focus();
      });
    }
  }
})();
