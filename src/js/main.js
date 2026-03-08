// ============================================
// SINK-SA — Main JavaScript
// ============================================

document.addEventListener("DOMContentLoaded", () => {
  initHeroSequence();
  initHeroOverlay();
  initHeroBgLoop();
  initHeader();
  initSmoothScroll();
  initScrollAnimations();
  initFloatingCTA();
  initLightbox();
  initProductFilters();
});

// --- Hero frame sequence (scroll-driven canvas, mobile-aware) ---
function initHeroSequence() {
  const canvas = document.getElementById('hero-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const TOTAL = 192;
  const frames = new Array(TOTAL);
  let currentFrame = 0;
  let loadedDir = null;

  function getFramesDir() {
    return window.innerWidth <= 768
      ? 'src/assets/video/frames-mobile'
      : 'src/assets/video/frames';
  }

  function draw(index) {
    const img = frames[index];
    if (!img || !img.complete || !img.naturalWidth) return;
    const cw = canvas.width, ch = canvas.height;
    const scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
    const sw = img.naturalWidth  * scale;
    const sh = img.naturalHeight * scale;
    ctx.clearRect(0, 0, cw, ch);
    ctx.drawImage(img, (cw - sw) / 2, (ch - sh) / 2, sw, sh);
  }

  function preload(dir) {
    for (let i = 0; i < TOTAL; i++) frames[i] = null;
    for (let i = 0; i < TOTAL; i++) {
      const img = new Image();
      const num = String(i + 1).padStart(4, '0');
      img.src = `${dir}/frame_${num}.webp`;
      img.onload = () => { if (i === 0) draw(0); };
      frames[i] = img;
    }
  }

  function resize() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
    const dir = getFramesDir();
    if (dir !== loadedDir) { loadedDir = dir; preload(dir); }
    draw(currentFrame);
  }

  function onScroll() {
    const section = document.getElementById('hero-sequence');
    if (!section) return;
    const scrolled = -section.getBoundingClientRect().top;
    const maxScroll = section.offsetHeight - window.innerHeight;
    if (scrolled < 0 || scrolled > maxScroll) return;
    const idx = Math.min(Math.floor((scrolled / maxScroll) * TOTAL), TOTAL - 1);
    if (idx !== currentFrame) { currentFrame = idx; draw(currentFrame); }
  }

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  resize();
}


// --- Hero curtain: eleva hacia arriba + steps bar inferior (index2.html) ---
function initHeroOverlay() {
  const curtain  = document.getElementById('hero-curtain');
  const overlay  = document.getElementById('hero-overlay');
  const stepsBar = document.getElementById('process-steps-bar');
  const steps    = document.querySelectorAll('.proc-step');
  if (!curtain || !overlay || !stepsBar || !steps.length) return;

  const STEPS     = steps.length;  // 5
  const SLIDE_END = 0.28;          // cortina termina de elevarse al 28% de scroll
  const TOP_CLIP  = 85;            // clip final desde arriba = 85% (queda 15% inferior)

  steps[0]?.classList.add('active');

  function update() {
    const section = document.getElementById('hero-sequence');
    if (!section) return;
    const scrolled  = -section.getBoundingClientRect().top;
    const maxScroll = section.offsetHeight - window.innerHeight;
    if (scrolled < 0) return;

    const p      = Math.min(scrolled / maxScroll, 1);
    const slideP = Math.min(p / SLIDE_END, 1);

    // Cortina se eleva (clip crece desde arriba)
    curtain.style.clipPath = `inset(${slideP * TOP_CLIP}% 0 0 0)`;

    // Hero copy: fade rápido antes de que la cortina suba mucho
    const textOpacity = slideP < 0.25 ? 1
      : slideP < 0.65 ? 1 - (slideP - 0.25) / 0.4
      : 0;
    overlay.style.opacity = String(textOpacity);

    // Steps bar: aparece cuando cortina casi asentada
    const barOpacity = slideP < 0.65 ? 0 : (slideP - 0.65) / 0.35;
    stepsBar.style.opacity = String(Math.min(barOpacity, 1));

    // Steps avanzan en fase 2 (p > SLIDE_END)
    if (p > SLIDE_END) {
      const stepP = (p - SLIDE_END) / (1 - SLIDE_END);
      const idx   = Math.min(Math.floor(stepP * STEPS), STEPS - 1);
      steps.forEach((s, i) => {
        s.classList.toggle('active', i === idx);
        s.classList.toggle('done',   i < idx);
      });
    }
  }

  window.addEventListener('scroll', update, { passive: true });
  update();
}


// --- Hero background frame loop (auto-play, 24fps) ---
function initHeroBgLoop() {
  const canvas = document.getElementById('hero-bg-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const TOTAL = 192;
  const frames = new Array(TOTAL);
  let loaded = 0;
  let playing = false;
  let current = 0;

  function resize() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function draw(index) {
    const img = frames[index];
    if (!img || !img.complete || !img.naturalWidth) return;
    const cw = canvas.width, ch = canvas.height;
    const scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
    const sw = img.naturalWidth  * scale;
    const sh = img.naturalHeight * scale;
    ctx.drawImage(img, (cw - sw) / 2, (ch - sh) / 2, sw, sh);
  }

  function loop() {
    current = (current + 1) % TOTAL;
    draw(current);
    setTimeout(() => requestAnimationFrame(loop), 1000 / 24);
  }

  for (let i = 0; i < TOTAL; i++) {
    const img = new Image();
    const num = String(i + 1).padStart(4, '0');
    img.src = `src/assets/video/frames/frame_${num}.webp`;
    img.onload = () => {
      loaded++;
      if (i === 0) { resize(); draw(0); }
      if (loaded === TOTAL && !playing) { playing = true; requestAnimationFrame(loop); }
    };
    frames[i] = img;
  }

  window.addEventListener('resize', resize, { passive: true });
  resize();
}


// --- Header logic (Sticky & Mobile Menu) ---
function initHeader() {
  const header = document.getElementById("header");
  const mobileMenuToggle = document.getElementById("mobile-menu-toggle");
  const mobileMenu = document.getElementById("mobile-menu");

  if (!header) return;

  // Sticky header on scroll
  const handleScroll = () => {
    if (window.scrollY > 20) {
      header.classList.add("header-scrolled");
    } else {
      header.classList.remove("header-scrolled");
    }
  };
  window.addEventListener("scroll", handleScroll, { passive: true });
  handleScroll();

  // Mobile menu toggle
  if (mobileMenuToggle && mobileMenu) {
    mobileMenuToggle.addEventListener("click", () => {
      const isExpanded = mobileMenuToggle.getAttribute("aria-expanded") === "true";
      mobileMenuToggle.setAttribute("aria-expanded", !isExpanded);
      mobileMenu.classList.toggle("hidden");
    });

    // Close mobile menu on link click
    mobileMenu.querySelectorAll("a").forEach(link => {
      link.addEventListener("click", () => {
        mobileMenu.classList.add("hidden");
        mobileMenuToggle.setAttribute("aria-expanded", "false");
      });
    });
  }
}


// --- Smooth scroll for anchor links ---
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (e) => {
      const href = anchor.getAttribute("href");
      if (href === "#") return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      const headerOffset = 80;
      const top = target.getBoundingClientRect().top + window.scrollY - headerOffset;
      window.scrollTo({ top, behavior: "smooth" });
    });
  });
}

// --- Fade-in on scroll (IntersectionObserver) ---
function initScrollAnimations() {
  const elements = document.querySelectorAll("[data-animate]");
  if (!elements.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("animate-in");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1, rootMargin: "0px 0px -40px 0px" }
  );

  elements.forEach((el) => observer.observe(el));
}


// --- Floating CTA visibility ---
function initFloatingCTA() {
  const cta = document.getElementById("floating-cta");
  if (!cta) return;

  const heroSeq = document.getElementById('hero-sequence');

  const update = () => {
    // En pages con hero-sequence (index2.html): esperar a que pase la sección hero
    const pastHero = heroSeq
      ? heroSeq.getBoundingClientRect().bottom <= window.innerHeight
      : window.scrollY > 600;
    if (pastHero) {
      cta.classList.add("visible");
    } else {
      cta.classList.remove("visible");
    }
  };

  window.addEventListener("scroll", update, { passive: true });
}

// --- Lightbox for gallery ---
function initLightbox() {
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const closeBtn = lightbox?.querySelector(".lightbox-close");
  if (!lightbox || !lightboxImg) return;

  // Open on gallery item click
  document.querySelectorAll(".gallery-item").forEach((item) => {
    item.addEventListener("click", () => {
      const img = item.querySelector("img");
      if (!img || !img.src) return;
      lightboxImg.src = img.src;
      lightboxImg.alt = img.alt || "Vista ampliada";
      lightbox.classList.add("active");
      document.body.style.overflow = "hidden";
    });
  });

  // Close
  const closeLightbox = () => {
    lightbox.classList.remove("active");
    document.body.style.overflow = "";
  };

  if (closeBtn) closeBtn.addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && lightbox.classList.contains("active")) closeLightbox();
  });
}

// --- Product filters (for productos.html) ---
function initProductFilters() {
  const filterBtns = document.querySelectorAll("[data-filter]");
  const products = document.querySelectorAll("[data-category]");
  if (!filterBtns.length || !products.length) return;

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.dataset.filter;

      // Update active state
      filterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      // Filter products
      products.forEach((product) => {
        if (filter === "todos" || product.dataset.category === filter) {
          product.style.display = "";
          product.style.opacity = "0";
          requestAnimationFrame(() => {
            product.style.transition = "opacity 0.4s ease";
            product.style.opacity = "1";
          });
        } else {
          product.style.opacity = "0";
          setTimeout(() => { product.style.display = "none"; }, 300);
        }
      });
    });
  });
}

// --- Modal (for product details) ---
function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.classList.add("active");
  document.body.style.overflow = "hidden";
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.classList.remove("active");
  document.body.style.overflow = "";
}

// Close modal on backdrop click
document.addEventListener("click", (e) => {
  if (e.target.classList.contains("modal-backdrop") && e.target.classList.contains("active")) {
    e.target.classList.remove("active");
    document.body.style.overflow = "";
  }
});

// Close modal on Escape
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    document.querySelectorAll(".modal-backdrop.active").forEach((m) => {
      m.classList.remove("active");
      document.body.style.overflow = "";
    });
  }
});
