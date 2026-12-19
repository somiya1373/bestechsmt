(() => {
  "use strict";

  // 1. Mobile Navigation Toggle (Shared across all pages)
  const navToggle = document.getElementById("navToggle");
  const primaryNav = document.getElementById("primaryNav");

  if (navToggle && primaryNav) {
    const closeMenu = () => {
      primaryNav.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
    };

    navToggle.addEventListener("click", () => {
      const open = primaryNav.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(open));
    });

    primaryNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMenu);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeMenu();
    });
  }

  // 2. Products Page: Category Filter + Search
  const tabButtons = document.querySelectorAll(".filter-tabs .tab-btn");
  const searchInput = document.getElementById("productSearch");
  const productBlocks = document.querySelectorAll(".product-block");
  const noResultsMsg = document.getElementById("noResultsMsg");

  if (productBlocks.length > 0) {
    let activeCategory = "all";

    const filterProducts = () => {
      const q = (searchInput ? searchInput.value : "").trim().toLowerCase();
      let shown = 0;

      productBlocks.forEach((block) => {
        const cat = block.dataset.category || "";
        const text = `${block.textContent} ${block.dataset.keywords || ""}`.toLowerCase();
        const matchCat = activeCategory === "all" || cat === activeCategory;
        const matchQuery = !q || text.includes(q);
        const visible = matchCat && matchQuery;

        block.hidden = !visible;
        if (visible) shown += 1;
      });

      if (noResultsMsg) {
        noResultsMsg.hidden = shown > 0;
      }
    };

    tabButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        tabButtons.forEach((b) => {
          b.classList.remove("active");
          b.setAttribute("aria-selected", "false");
        });
        btn.classList.add("active");
        btn.setAttribute("aria-selected", "true");
        activeCategory = btn.dataset.filter || "all";
        filterProducts();
      });
    });

    if (searchInput) {
      searchInput.addEventListener("input", filterProducts);
    }
  }

  // 3. Stencil Cleaning Roll Variant Switcher
  const rollVariants = {
    pp: "<strong>PP (Polypropylene) Variant:</strong> High tensile strength and low-lint absorbency designed for automated SMT stencil cleaning cycles.",
    plain: "<strong>Plain Variant:</strong> Standard cleanroom wiping material engineered for reliable solder paste removal and consistent print clarity.",
    custom: "<strong>Custom Specifications:</strong> Custom widths, roll lengths, core inner/outer diameters, and material specs tailored to your printer model."
  };

  const varButtons = document.querySelectorAll(".var-btn");
  const rollVariantNote = document.getElementById("rollVariantNote");

  varButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      varButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const copy = rollVariants[btn.dataset.roll];
      if (rollVariantNote && copy) {
        rollVariantNote.innerHTML = copy;
      }
    });
  });

  // 4. About Page: Industries Tabs
  const industryCopy = {
    ems: {
      label: "EMS & SMT Manufacturing:",
      text: "Contract manufacturers rely on BESTech for trial-validated refurbished SMT lines, custom PP & Plain stencil cleaning rolls, multi-brand OEM spares, and PAN India AMC support."
    },
    auto: {
      label: "Automotive Electronics:",
      text: "Automotive suppliers use our trial-validated SPI & AOI inspection systems, Dr. Storage dry cabinets for strict MSL compliance, and structural/protective adhesives."
    },
    consumer: {
      label: "Consumer Electronics:",
      text: "High-volume lines depend on rapid replacement spares for Fuji, Yamaha, and Panasonic equipment alongside continuous stencil roll and ESD supply."
    },
    industrial: {
      label: "Industrial & Power Electronics:",
      text: "Power and industrial manufacturers source thermal conductive materials, protective glues, dry PCB storage cabinets, and preventive maintenance support."
    }
  };

  const indButtons = document.querySelectorAll(".ind-btn");
  const industryDetail = document.getElementById("industryDetail");

  indButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const info = industryCopy[btn.dataset.industry];
      if (!info || !industryDetail) return;

      indButtons.forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");

      industryDetail.textContent = "";
      const strong = document.createElement("strong");
      strong.textContent = `${info.label} `;
      industryDetail.append(strong, document.createTextNode(info.text));
    });
  });

  // 5. Contact Page: URL ?topic= Pre-fill, Copy Buttons & Form Submission
  const fTopic = document.getElementById("fTopic");
  const fDesk = document.getElementById("fDesk");
  if (fTopic) {
    const params = new URLSearchParams(window.location.search);
    const topicParam = params.get("topic");
    if (topicParam) {
      const match = Array.from(fTopic.options).find((o) => o.value === topicParam);
      if (match) {
        fTopic.value = topicParam;
      }
      if (fDesk && topicParam.includes("Dr. Storage")) {
        fDesk.value = "Bestechsmt@outlook.com";
      }
    }
  }

  document.querySelectorAll(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const text = btn.dataset.copy || "";
      const prev = btn.textContent;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
        } else {
          const area = document.createElement("textarea");
          area.value = text;
          area.style.position = "fixed";
          area.style.left = "-9999px";
          document.body.appendChild(area);
          area.select();
          document.execCommand("copy");
          document.body.removeChild(area);
        }
        btn.textContent = "Copied";
      } catch {
        btn.textContent = "Failed";
      }
      setTimeout(() => {
        btn.textContent = prev;
      }, 1500);
    });
  });

  const contactForm = document.getElementById("contactForm");
  const formStatus = document.getElementById("formStatus");

  // Phone: Indian mobile (10 digits starting 6-9, optional +91 / 91 / 0)
  // or international with + and country code (8-15 digits).
  const phoneMessage = (value) => {
    if (!value) return "Phone number is required.";
    if (/[^\d+\s\-().]/.test(value)) return "Phone number can contain only digits, spaces, +, - and brackets.";
    const p = value.replace(/[\s\-().]/g, "");
    if (/^(\+?91|0)?[6-9]\d{9}$/.test(p)) return "";
    if (/^\+(?!91)\d{8,15}$/.test(p)) return "";
    return "Enter a valid 10-digit mobile number (e.g. +91 98XXXXXXXX), or an international number with country code.";
  };

  const emailMessage = (value) => {
    if (!value) return "Email is required.";
    if (value.length > 150 || /\.\./.test(value) ||
        !/^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/.test(value)) {
      return "Enter a valid email address (e.g. name@company.com).";
    }
    return "";
  };

  const setFieldError = (input, msg) => {
    const box = document.getElementById(`${input.id}Error`);
    input.setAttribute("aria-invalid", msg ? "true" : "false");
    if (box) {
      box.textContent = msg;
      box.hidden = !msg;
    }
  };

  [["fPhone", phoneMessage], ["fEmail", emailMessage]].forEach(([id, check]) => {
    const input = document.getElementById(id);
    if (!input) return;
    // Check when the user leaves the field; clear the error as soon as it becomes valid.
    input.addEventListener("blur", () => input.value.trim() && setFieldError(input, check(input.value.trim())));
    input.addEventListener("input", () => {
      if (input.getAttribute("aria-invalid") === "true" && !check(input.value.trim())) setFieldError(input, "");
    });
  });

  if (contactForm && formStatus) {
    contactForm.addEventListener("submit", (e) => {
      e.preventDefault();

      const name = document.getElementById("fName").value.trim();
      const company = document.getElementById("fCompany").value.trim();
      const phoneInput = document.getElementById("fPhone");
      const emailInput = document.getElementById("fEmail");
      const phone = phoneInput.value.trim();
      const email = emailInput.value.trim();
      const topic = document.getElementById("fTopic").value;
      const deskEl = document.getElementById("fDesk");
      const desk = deskEl ? deskEl.value : "bestechsmt@outlook.com";
      const message = document.getElementById("fMessage").value.trim();

      const phoneError = phoneMessage(phone);
      const emailError = emailMessage(email);
      setFieldError(phoneInput, phoneError);
      setFieldError(emailInput, emailError);

      if (!name || !message || phoneError || emailError) {
        formStatus.hidden = false;
        formStatus.classList.add("error");
        formStatus.textContent = !name || !message
          ? "Please fill in your name and your requirement, and check the highlighted fields."
          : "Please correct the highlighted fields.";
        (phoneError ? phoneInput : emailError ? emailInput : null)?.focus();
        return;
      }

      const submitBtn = document.getElementById("submitBtn");
      const honeypot = document.getElementById("fWebsite");
      const showStatus = (msg, isError) => {
        formStatus.hidden = false;
        formStatus.classList.toggle("error", isError);
        formStatus.textContent = msg;
      };

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Sending...";
      }
      showStatus("Sending your inquiry...", false);

      fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          company,
          phone,
          email,
          topic,
          message,
          website: honeypot ? honeypot.value : ""
        })
      })
        .then(async (res) => {
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data.ok) {
            throw new Error(data.error || "Could not send your inquiry.");
          }
          contactForm.reset();
          showStatus(`Thank you, ${name}! Your inquiry has been sent. Our team will contact you shortly.`, false);
        })
        .catch((err) => {
          showStatus(`${err.message} You can also reach us at ${desk} or +91 7340717249.`, true);
        })
        .finally(() => {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = "Send Inquiry";
          }
        });
    });
  }
})();
