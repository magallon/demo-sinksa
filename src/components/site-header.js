/**
 * site-header.js
 * Native Web Component for the SINK-SA Header
 */

class SiteHeader extends HTMLElement {
    connectedCallback() {
        this.render();
        this.initMenu();
        this.initScroll();
        this.highlightActiveLink();
    }

    render() {
        this.innerHTML = `
      <header id="header" class="fixed top-0 left-0 right-0 z-50">
        <div class="max-w-7xl mx-auto px-6 lg:px-8">
          <div class="flex items-center justify-between" style="height:68px;">
            <!-- Logo -->
            <a href="index.html" class="flex-shrink-0">
              <img src="src/assets/Logo-Sinksa-Horizontal.webp" alt="SINK-SA" class="h-20 w-auto" width="300" height="80">
            </a>

            <!-- Desktop nav -->
            <nav class="hidden lg:flex items-center gap-8">
              <a href="index.html" class="nav-link">Inicio</a>
              <a href="productos.html" class="nav-link">Productos</a>
              <a href="nosotros.html" class="nav-link">Nosotros</a>
              <a href="nosotros.html#contacto" class="nav-link">Contacto</a>
            </nav>

            <!-- CTA + hamburger -->
            <div class="flex items-center gap-4">
              <a href="nosotros.html#contacto" class="hidden lg:inline-flex btn-primary">
                Solicitar Cotización
              </a>
              <button id="mobile-menu-toggle" class="lg:hidden p-2" style="color:#e8edf2;" aria-expanded="false" aria-label="Abrir menú">
                <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        <!-- Mobile menu -->
        <div id="mobile-menu" class="hidden lg:hidden" style="background:#101922; border-top:1px solid rgba(232,237,242,0.05);">
          <div class="max-w-7xl mx-auto px-6 py-5 flex flex-col gap-4">
            <a href="index.html" class="nav-link py-1">Inicio</a>
            <a href="productos.html" class="nav-link py-1">Productos</a>
            <a href="nosotros.html" class="nav-link py-1">Nosotros</a>
            <a href="nosotros.html#contacto" class="nav-link py-1">Contacto</a>
            <a href="nosotros.html#contacto" class="btn-primary mt-2 justify-center">Solicitar Cotización</a>
          </div>
        </div>
      </header>
    `;
    }

    initMenu() {
        const mobileMenuToggle = this.querySelector('#mobile-menu-toggle');
        const mobileMenu = this.querySelector('#mobile-menu');

        if (mobileMenuToggle && mobileMenu) {
            mobileMenuToggle.addEventListener('click', () => {
                const isHidden = mobileMenu.classList.contains('hidden');
                if (isHidden) {
                    mobileMenu.classList.remove('hidden');
                    mobileMenuToggle.setAttribute('aria-expanded', 'true');
                } else {
                    mobileMenu.classList.add('hidden');
                    mobileMenuToggle.setAttribute('aria-expanded', 'false');
                }
            });
        }

        // Close menu when clicking a link
        this.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => {
                mobileMenu?.classList.add('hidden');
                mobileMenuToggle?.setAttribute('aria-expanded', 'false');
            });
        });
    }

    initScroll() {
        const header = this.querySelector('#header');
        if (!header) return;

        const update = () => {
            if (window.scrollY > 60) {
                header.classList.add('header-scrolled');
            } else {
                header.classList.remove('header-scrolled');
            }
        };

        window.addEventListener('scroll', update, { passive: true });
        update();
    }

    highlightActiveLink() {
        const currentPath = window.location.pathname.split('/').pop() || 'index.html';
        this.querySelectorAll('.nav-link').forEach(link => {
            const href = link.getAttribute('href');
            if (href === currentPath) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });
    }
}

customElements.define('site-header', SiteHeader);
