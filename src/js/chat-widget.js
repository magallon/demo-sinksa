/**
 * Veltix AI Chat Widget
 * Widget flotante de chat conectado a webhook n8n con sistema RAG
 * Adaptado del proyecto Vantus - Autocontenido (sin dependencias externas)
 *
 * Uso: Incluir DESPUÉS de los scripts del chat principal
 *   <script src="../js/chat-widget.js"></script>
 *   Luego inicializar con: VeltixWidget.init('laboral') o el baseType correspondiente
 */

(function (global) {
  'use strict';

  // ─── Helpers internos (autocontenidos) ───────────────────────────────────

  function generateId(prefix) {
    prefix = prefix || 'veltix';
    return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 9);
  }

  function getCurrentTime() {
    try {
      return new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: true });
    } catch (e) {
      var d = new Date();
      var h = d.getHours(), m = d.getMinutes().toString().padStart(2, '0');
      var ampm = h >= 12 ? 'PM' : 'AM';
      h = h % 12 || 12;
      return h + ':' + m + ' ' + ampm;
    }
  }

  function sanitizeText(str) {
    if (typeof str !== 'string') return '';
    var div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML
      .replace(/on\w+\s*=/gi, '')
      .replace(/javascript:/gi, '')
      .replace(/data:text\/html/gi, '');
  }

  function scrollToBottom(el) {
    if (!el) return;
    setTimeout(function () {
      el.scrollTo ? el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }) : (el.scrollTop = el.scrollHeight);
    }, 50);
  }

  function onReady(cb) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', cb);
    } else {
      cb();
    }
  }

  // ─── sessionStorage helpers ──────────────────────────────────────────────

  var STORAGE_PREFIX = 'vw_';

  function storageGet(key) {
    try { return sessionStorage.getItem(STORAGE_PREFIX + key); } catch (e) { return null; }
  }

  function storageSet(key, value) {
    try { sessionStorage.setItem(STORAGE_PREFIX + key, value); } catch (e) { }
  }

  function saveMessages() {
    try {
      var toSave = messageHistory.map(function (m) {
        return { sender: m.sender, text: m.text, time: m.time, isError: m.isError };
      });
      storageSet('messages', JSON.stringify(toSave));
    } catch (e) { }
  }

  function loadMessages() {
    try {
      var raw = storageGet('messages');
      return raw ? JSON.parse(raw) : [];
    } catch (e) { return []; }
  }

  // ─── Configuración por tipo de base ──────────────────────────────────────

  var BASE_CONFIGS = {
    // Conocimiento Interno
    imss: {
      webhookUrl: 'https://cmn8n.veltix.io/webhook/imss',
      botName: 'Pay',
      botAvatar: 'P',
      welcomeMessage: '¡Hola! Soy Pay, tu asistente de conocimiento del IMSS. ¿En qué puedo ayudarte hoy?',
      source: 'veltix-demo-imss'
    },
    laboral: {
      webhookUrl: 'https://cmn8n.veltix.io/webhook/laboral',
      botName: 'Pay',
      botAvatar: 'P',
      welcomeMessage: '¡Hola! Soy Pay, tu asistente de Normativa Laboral. Pregúntame sobre la Ley Federal del Trabajo, IMSS y más.',
      source: 'veltix-demo-laboral'
    },
    afore: {
      webhookUrl: 'https://cmn8n.veltix.io/webhook/afore',
      botName: 'Pay',
      botAvatar: 'P',
      welcomeMessage: '¡Hola! Soy Pay, tu asistente de AFORE. Puedo orientarte sobre ahorro para el retiro, CONSAR y más.',
      source: 'veltix-demo-afore'
    },
    // Información Pública de Negocio
    dental: {
      webhookUrl: 'https://cmn8n.veltix.io/webhook/dental',
      botName: 'Pay',
      botAvatar: 'P',
      welcomeMessage: '¡Hola! Soy Pay, el asistente de Clínica DentalPro. ¿En qué puedo ayudarte?',
      source: 'veltix-demo-dental'
    },
    inmobiliaria: {
      webhookUrl: 'https://cmn8n.veltix.io/webhook/inmobiliaria',
      botName: 'Pay',
      botAvatar: 'P',
      welcomeMessage: '¡Hola! Soy Pay, el asistente de Inmobiliaria Habitat. ¿Buscas una propiedad o tienes dudas sobre nuestros procesos?',
      source: 'veltix-demo-inmobiliaria'
    },
    edutech: {
      webhookUrl: 'https://cmn8n.veltix.io/webhook/edutech',
      botName: 'Pay',
      botAvatar: 'P',
      welcomeMessage: '¡Hola! Soy Pay, el asistente de Academia EduTech. ¿Te interesa conocer nuestros cursos, precios o modalidades?',
      source: 'veltix-demo-edutech'
    }
  };

  var DEFAULT_CONFIG = {
    webhookUrl: 'https://cmn8n.vantus.io/webhook/a0f2d5a4-5f9c-453a-ac99-df68b66e5ec8',
    botName: 'Pay',
    botAvatar: 'P',
    welcomeMessage: '¡Hola! Soy Pay, el asistente virtual de Sink-SA. Puedo ayudarte con cotizaciones, tiempos de fabricación y cualquier consulta sobre nuestros equipos de acero inoxidable.',
    source: 'sinksa-web-widget',
    maxRetries: 3,
    retryDelay: 1000,
    placeholder: 'Escribe tu pregunta...'
  };

  // ─── Estado del widget ──────────────────────────────────────────────────

  var WIDGET_ID = generateId('vw');
  var isOpen = false;
  var isTyping = false;
  var isFullscreen = false;
  var messageHistory = [];
  var sessionId = generateId('session');
  var CONFIG = {};
  var elements = {};

  // ─── Markdown renderer (fallback si marked.js no está cargado) ──────────

  var markedLoaded = false;

  function loadMarkedLazy() {
    if (typeof marked !== 'undefined' || markedLoaded) return;
    markedLoaded = true;
    var s = document.createElement('script');
    // Buscar el path relativo correcto
    var scripts = document.querySelectorAll('script[src]');
    var base = '';
    for (var i = 0; i < scripts.length; i++) {
      if (scripts[i].src.indexOf('chat-widget.js') !== -1) {
        base = scripts[i].src.replace('chat-widget.js', '');
        break;
      }
    }
    s.src = base + 'marked.min.js';
    s.onload = function () {
      if (typeof marked !== 'undefined') {
        marked.setOptions({ breaks: true, gfm: true });
      }
    };
    document.head.appendChild(s);
  }

  function renderMarkdown(text) {
    if (typeof marked !== 'undefined') {
      return marked.parse(text);
    }
    return text
      .replace(/^### (.*$)/gim, '<h3>$1</h3>')
      .replace(/^## (.*$)/gim, '<h2>$1</h2>')
      .replace(/^# (.*$)/gim, '<h1>$1</h1>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/__(.*?)__/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/_(.*?)_/g, '<em>$1</em>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
      .replace(/^\- (.*$)/gim, '<li>$1</li>')
      .replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>')
      .replace(/\n/g, '<br>');
  }

  // ─── Creación del DOM ────────────────────────────────────────────────────

  function createWidget() {
    var container = document.createElement('div');
    container.id = WIDGET_ID;
    container.className = 'vw-widget';
    container.innerHTML =
      // Botón flotante
      '<button id="' + WIDGET_ID + '-btn" class="vw-toggle" aria-label="Abrir asistente virtual" aria-expanded="false">' +
      '<div class="vw-icon vw-icon--open">' +
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>' +
      '</div>' +
      '<div class="vw-icon vw-icon--close">' +
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>' +
      '</div>' +
      '</button>' +

      // Panel de chat
      '<div id="' + WIDGET_ID + '-panel" class="vw-panel" role="dialog" aria-label="Chat con asistente virtual" aria-hidden="true">' +
      // Header
      '<div class="vw-header">' +
      '<div class="vw-header__info">' +
      '<div class="vw-avatar"><span>' + CONFIG.botAvatar + '</span><div class="vw-status"></div></div>' +
      '<div class="vw-header__text">' +
      '<h3 class="vw-bot-name">' + CONFIG.botName + '</h3>' +
      '<span class="vw-online">En línea</span>' +
      '</div>' +
      '</div>' +
      '<div class="vw-header__actions">' +
      '<button class="vw-reset-btn" aria-label="Reiniciar conversaci\u00f3n" title="Nueva conversaci\u00f3n">' +
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>' +
      '</button>' +
      '<button class="vw-fullscreen-btn" aria-label="Expandir" title="Expandir">' +
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>' +
      '</button>' +
      '<button class="vw-close-btn" aria-label="Cerrar chat">' +
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>' +
      '</button>' +
      '</div>' +
      '</div>' +

      // Mensajes (vacío — se puebla desde historial o bienvenida tras bindEvents)
      '<div id="' + WIDGET_ID + '-messages" class="vw-messages" role="log" aria-live="polite">' +
      '</div>' +

      // Typing indicator
      '<div id="' + WIDGET_ID + '-typing" class="vw-typing" aria-hidden="true">' +
      '<div class="vw-typing__dots"><span></span><span></span><span></span></div>' +
      '</div>' +

      // Input
      '<div class="vw-input-area">' +
      '<form id="' + WIDGET_ID + '-form" class="vw-form">' +
      '<input type="text" id="' + WIDGET_ID + '-input" class="vw-input" placeholder="' + CONFIG.placeholder + '" autocomplete="off" aria-label="Escribe tu mensaje" />' +
      '<button type="submit" class="vw-send-btn" aria-label="Enviar" disabled>' +
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>' +
      '</button>' +
      '</form>' +
      '</div>' +

      // Branding
      '<div class="vw-branding">Desarrollado con tecnología de <a href="https://veltix.io" target="_blank" rel="noopener noreferrer">Veltix</a></div>' +
      '</div>';

    document.body.appendChild(container);
    injectStyles();
    bindEvents();

    // ── Restaurar historial o mostrar bienvenida ─────────────────────────────
    var msgContainer = document.getElementById(WIDGET_ID + '-messages');
    if (messageHistory.length > 0) {
      // Repintar mensajes guardados directamente al DOM (sin re-guardar en storage)
      messageHistory.forEach(function (m) {
        var div = document.createElement('div');
        div.className = 'vw-msg vw-msg--' + m.sender + (m.isError ? ' vw-msg--error' : '');
        var safe = sanitizeText(m.text);
        var md = renderMarkdown(safe);
        var linked = md.replace(
          /(https?:\/\/[^\s&<>"']+)/g,
          '<a href="$1" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline;">$1</a>'
        );
        var timeStr = m.time ? new Date(m.time).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: true }) : '';
        div.innerHTML =
          '<div class="vw-msg__content">' + linked + '</div>' +
          '<span class="vw-msg__time">' + timeStr + '</span>';
        msgContainer.appendChild(div);
      });
      scrollToBottom(msgContainer);
    } else {
      // Primera vez: mostrar el mensaje de bienvenida
      var welcomeDiv = document.createElement('div');
      welcomeDiv.className = 'vw-msg vw-msg--bot';
      welcomeDiv.innerHTML =
        '<div class="vw-msg__content"><p>' + CONFIG.welcomeMessage + '</p></div>' +
        '<span class="vw-msg__time">' + getCurrentTime() + '</span>';
      msgContainer.appendChild(welcomeDiv);
    }

    // ── Restaurar estado abierto/cerrado ─────────────────────────────────────
    if (isOpen) {
      elements.toggleBtn.classList.add('active');
      elements.toggleBtn.setAttribute('aria-expanded', 'true');
      elements.panel.classList.add('active');
      elements.panel.setAttribute('aria-hidden', 'false');
      loadMarkedLazy();
      scrollToBottom(msgContainer);
    }
  }

  // ─── Estilos CSS (autocontenidos, adaptados a design system Veltix) ──────

  function injectStyles() {
    if (document.getElementById('vw-styles')) return;
    var s = document.createElement('style');
    s.id = 'vw-styles';
    s.textContent = `
      /* ===== VELTIX CHAT WIDGET ===== */
      .vw-widget {
        position: fixed;
        bottom: 24px;
        right: 24px;
        z-index: 9990;
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      }

      /* ── Botón flotante ── */
      .vw-toggle {
        position: relative;
        width: 62px;
        height: 62px;
        border-radius: 50%;
        background: linear-gradient(135deg, var(--accent, #7c5cfc) 0%, var(--primary, #5b3fd4) 100%);
        border: 2px solid var(--accent, #7c5cfc);
        cursor: pointer;
        box-shadow: 0 8px 32px rgba(124, 92, 252, 0.45), 0 4px 16px rgba(0,0,0,0.4), 0 0 20px rgba(124, 92, 252, 0.25);
        transition: transform 0.3s cubic-bezier(0.4,0,0.2,1), box-shadow 0.3s cubic-bezier(0.4,0,0.2,1);
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .vw-toggle:hover {
        transform: scale(1.08);
        box-shadow: 0 12px 40px rgba(124, 92, 252, 0.6), 0 6px 20px rgba(0,0,0,0.5);
      }
      .vw-toggle:active { transform: scale(0.95); }

      /* Anillo radar */
      .vw-toggle::before, .vw-toggle::after {
        content: '';
        position: absolute;
        inset: -4px;
        border-radius: 50%;
        border: 2px solid rgba(124, 92, 252, 0.4);
        background: transparent;
        animation: vwRadar 3s ease-out infinite;
        pointer-events: none;
      }
      .vw-toggle::after {
        inset: -8px;
        border-color: rgba(124, 92, 252, 0.2);
        animation-delay: 1.5s;
      }
      @keyframes vwRadar {
        0%   { transform: scale(1); opacity: 0.8; }
        100% { transform: scale(1.5); opacity: 0; }
      }

      .vw-icon {
        position: absolute;
        width: 28px;
        height: 28px;
        color: white;
        transition: all 0.3s cubic-bezier(0.4,0,0.2,1);
      }
      .vw-icon svg { width: 100%; height: 100%; }
      .vw-icon--open  { opacity: 1; transform: rotate(0deg) scale(1); }
      .vw-icon--close { opacity: 0; transform: rotate(-90deg) scale(0.5); }
      .vw-toggle.active .vw-icon--open  { opacity: 0; transform: rotate(90deg) scale(0.5); }
      .vw-toggle.active .vw-icon--close { opacity: 1; transform: rotate(0deg) scale(1); }

      /* ── Panel ── */
      .vw-panel {
        position: absolute;
        bottom: 80px;
        right: 0;
        width: 380px;
        max-width: calc(100vw - 48px);
        height: 520px;
        max-height: calc(100vh - 140px);
        background: rgba(10, 8, 18, 0.98);
        backdrop-filter: blur(20px);
        -webkit-backdrop-filter: blur(20px);
        border: 1px solid rgba(255,255,255,0.08);
        border-radius: 20px;
        box-shadow: 0 25px 80px rgba(0,0,0,0.6), 0 10px 30px rgba(0,0,0,0.4), 0 0 0 1px rgba(124,92,252,0.1);
        display: flex;
        flex-direction: column;
        opacity: 0;
        visibility: hidden;
        transform: translateY(20px) scale(0.95);
        transition: transform 0.3s cubic-bezier(0.4,0,0.2,1), opacity 0.3s cubic-bezier(0.4,0,0.2,1), visibility 0.3s;
        overflow: hidden;
      }
      .vw-panel.active {
        opacity: 1;
        visibility: visible;
        transform: translateY(0) scale(1);
      }

      /* ── Header ── */
      .vw-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 16px 20px;
        background: linear-gradient(135deg, rgba(124,92,252,0.12) 0%, rgba(91,63,212,0.08) 100%);
        border-bottom: 1px solid rgba(255,255,255,0.07);
        flex-shrink: 0;
      }
      .vw-header__info { display: flex; align-items: center; gap: 12px; }
      .vw-header__text { display: flex; flex-direction: column; }
      .vw-header__actions { display: flex; align-items: center; gap: 4px; }

      .vw-avatar {
        position: relative;
        width: 44px;
        height: 44px;
        background: linear-gradient(135deg, var(--accent, #7c5cfc) 0%, var(--primary, #5b3fd4) 100%);
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 700;
        font-size: 13px;
        color: white;
        letter-spacing: 0.5px;
        flex-shrink: 0;
      }
      .vw-status {
        position: absolute;
        bottom: 2px; right: 2px;
        width: 12px; height: 12px;
        background: #22c55e;
        border: 2px solid #0a0812;
        border-radius: 50%;
      }

      .vw-bot-name { font-size: 15px; font-weight: 600; color: #fff; margin: 0; }
      .vw-online   { font-size: 11px; color: rgba(255,255,255,0.5); }

      .vw-close-btn, .vw-fullscreen-btn {
        width: 34px; height: 34px;
        border-radius: 8px;
        background: rgba(255,255,255,0.06);
        border: none; cursor: pointer;
        display: flex; align-items: center; justify-content: center;
        color: rgba(255,255,255,0.5);
        transition: all 0.2s ease;
      }
      .vw-close-btn { background: rgba(220,38,38,0.18); color: #ef4444; }
      .vw-close-btn:hover { background: rgba(220,38,38,0.32); color: #f87171; }
      .vw-fullscreen-btn:hover { background: rgba(255,255,255,0.12); color: #fff; }
      .vw-close-btn svg, .vw-fullscreen-btn svg { width: 17px; height: 17px; }

      /* ── Mensajes ── */
      .vw-messages {
        flex: 1;
        overflow-y: auto;
        padding: 20px;
        display: flex;
        flex-direction: column;
        gap: 14px;
        scroll-behavior: smooth;
        scrollbar-width: thin;
        scrollbar-color: rgba(255,255,255,0.1) transparent;
      }
      .vw-messages::-webkit-scrollbar { width: 5px; }
      .vw-messages::-webkit-scrollbar-track { background: transparent; }
      .vw-messages::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 3px; }

      .vw-msg {
        display: flex;
        flex-direction: column;
        max-width: 86%;
        animation: vwMsgIn 0.3s ease;
      }
      @keyframes vwMsgIn {
        from { opacity: 0; transform: translateY(8px); }
        to   { opacity: 1; transform: translateY(0); }
      }
      .vw-msg--bot { align-self: flex-start; }
      .vw-msg--user { align-self: flex-end; }

      .vw-msg__content {
        padding: 11px 15px;
        border-radius: 16px;
        font-size: 14px;
        line-height: 1.6;
        word-wrap: break-word;
      }
      .vw-msg--bot .vw-msg__content {
        background: rgba(255,255,255,0.06);
        color: rgba(255,255,255,0.9);
        border: 1px solid rgba(255,255,255,0.08);
        border-bottom-left-radius: 4px;
      }
      .vw-msg--user .vw-msg__content {
        background: rgba(124,92,252,0.22);
        color: white;
        border: 1px solid rgba(124,92,252,0.45);
        border-bottom-right-radius: 4px;
      }
      .vw-msg--error .vw-msg__content {
        background: rgba(220,38,38,0.2) !important;
        border-color: #ef4444 !important;
      }

      /* Elementos Markdown dentro de mensajes */
      .vw-msg__content p { margin: 6px 0; }
      .vw-msg__content p:first-child { margin-top: 0; }
      .vw-msg__content p:last-child { margin-bottom: 0; }
      .vw-msg__content h1,.vw-msg__content h2,.vw-msg__content h3 { margin: 8px 0 4px; font-weight: 600; }
      .vw-msg__content h1 { font-size: 17px; }
      .vw-msg__content h2 { font-size: 15px; }
      .vw-msg__content h3 { font-size: 14px; }
      .vw-msg__content strong, .vw-msg__content b { font-weight: 600; }
      .vw-msg__content em { font-style: italic; }
      .vw-msg__content code { background: rgba(0,0,0,0.25); padding: 1px 5px; border-radius: 4px; font-size: 12px; }
      .vw-msg__content ul, .vw-msg__content ol { margin: 6px 0; padding-left: 18px; }
      .vw-msg__content li { margin: 3px 0; }
      .vw-msg__content a { color: inherit; text-decoration: underline; }

      .vw-msg__time {
        font-size: 10px;
        color: rgba(255,255,255,0.3);
        margin-top: 3px;
        padding: 0 3px;
      }
      .vw-msg--user .vw-msg__time { align-self: flex-end; }

      /* ── Typing indicator ── */
      .vw-typing { display: none; padding: 0 20px 10px; }
      .vw-typing.active { display: block; }
      .vw-typing__dots {
        display: flex; gap: 4px; padding: 10px 14px;
        background: rgba(255,255,255,0.06);
        border: 1px solid rgba(255,255,255,0.08);
        border-radius: 16px; border-bottom-left-radius: 4px;
        width: fit-content;
      }
      .vw-typing__dots span {
        width: 7px; height: 7px;
        background: var(--accent, #7c5cfc);
        border-radius: 50%;
        animation: vwBounce 1.4s infinite ease-in-out both;
      }
      .vw-typing__dots span:nth-child(1) { animation-delay: -0.32s; }
      .vw-typing__dots span:nth-child(2) { animation-delay: -0.16s; }
      @keyframes vwBounce {
        0%, 80%, 100% { transform: scale(0.6); opacity: 0.5; }
        40% { transform: scale(1); opacity: 1; }
      }

      /* ── Input ── */
      .vw-input-area {
        padding: 14px 18px;
        border-top: 1px solid rgba(255,255,255,0.07);
        background: rgba(10,8,18,0.8);
        flex-shrink: 0;
      }
      .vw-form { display: flex; gap: 10px; align-items: center; }
      .vw-input {
        flex: 1; padding: 11px 15px;
        background: rgba(255,255,255,0.06);
        border: 1px solid rgba(255,255,255,0.1);
        border-radius: 12px; color: white;
        font-size: 14px; font-family: inherit;
        outline: none; transition: all 0.2s ease;
      }
      .vw-input::placeholder { color: rgba(255,255,255,0.3); }
      .vw-input:focus { border-color: var(--accent, #7c5cfc); background: rgba(124,92,252,0.08); }

      .vw-send-btn {
        width: 44px; height: 44px; border-radius: 12px;
        background: linear-gradient(135deg, var(--accent, #7c5cfc) 0%, var(--primary, #5b3fd4) 100%);
        border: none; cursor: pointer;
        display: flex; align-items: center; justify-content: center;
        color: white; transition: all 0.2s ease; flex-shrink: 0;
      }
      .vw-send-btn:hover:not(:disabled) { transform: scale(1.06); box-shadow: 0 4px 14px rgba(124,92,252,0.4); }
      .vw-send-btn:disabled { opacity: 0.45; cursor: not-allowed; }
      .vw-send-btn svg { width: 19px; height: 19px; }

      /* ── Branding ── */
      .vw-branding {
        text-align: center; padding: 5px 16px;
        font-size: 10px; color: rgba(255,255,255,0.2);
        border-top: 1px solid rgba(255,255,255,0.04);
        background: rgba(10,8,18,0.6);
        flex-shrink: 0;
      }
      .vw-branding a { color: var(--accent-amber, #f4c97a); text-decoration: none; font-weight: 600; }
      .vw-branding a:hover { text-decoration: underline; }

      /* ── Fullscreen ── */
      .vw-panel.vw-fullscreen {
        position: fixed; top: 0; left: 0; right: 0; bottom: 0;
        width: 100vw; height: 100vh; height: 100dvh;
        max-width: none; max-height: none;
        border-radius: 0; z-index: 9991;
      }

      /* ── Reset btn ── */
      .vw-reset-btn {
        width: 32px; height: 32px; border-radius: 8px;
        background: rgba(255,255,255,0.05); border: none; cursor: pointer;
        display: flex; align-items: center; justify-content: center;
        color: rgba(255,255,255,0.6); transition: background 0.2s ease, color 0.2s ease;
      }
      .vw-reset-btn:hover {
        background: rgba(255,255,255,0.1);
        color: #fff;
      }
      .vw-reset-btn svg { width: 16px; height: 16px; transition: transform 0.5s ease; }

      /* ── Responsive m\u00f3vil (max 480px) ── */
      @media (max-width: 480px) {
        .vw-widget { bottom: 16px; right: 16px; }
        .vw-toggle { width: 56px; height: 56px; }

        .vw-panel {
          position: fixed;
          bottom: 80px; right: 16px; left: 16px;
          width: auto; max-width: none;
          height: calc(100vh - 120px); height: calc(100dvh - 120px);
          max-height: 520px;
        }

        .vw-panel.vw-fullscreen {
          position: fixed;
          top: 0; left: 0; right: 0; bottom: 0;
          width: 100vw;
          height: 100vh; height: 100dvh;
          max-height: 100vh; max-height: 100dvh;
          border-radius: 0; z-index: 9991;
        }

        .vw-panel.vw-fullscreen .vw-fullscreen-btn,
        .vw-panel.vw-fullscreen .vw-close-btn {
          position: relative; top: auto; right: auto;
        }

        .vw-panel.vw-fullscreen .vw-header {
          padding-top: 16px; padding-right: 20px;
        }
      }

      /* ── Tablet (481px \u2013 1024px) ── */
      @media (min-width: 481px) and (max-width: 1024px) {
        .vw-panel {
          position: fixed;
          bottom: 80px; right: 24px;
          width: 90vw; max-width: 500px;
          height: 70vh; max-height: 600px;
        }

        .vw-panel.vw-fullscreen {
          position: fixed;
          top: 0; left: 0; right: 0; bottom: 0;
          width: 100vw; max-width: none;
          height: 100vh; height: 100dvh;
          max-height: 100vh; max-height: 100dvh;
          border-radius: 0; z-index: 9991;
        }

        .vw-panel.vw-fullscreen .vw-fullscreen-btn,
        .vw-panel.vw-fullscreen .vw-close-btn {
          position: relative; top: auto; right: auto;
        }

        .vw-panel.vw-fullscreen .vw-header {
          padding-top: 16px; padding-right: 20px;
        }
      }

      /* ── Desktop fullscreen (min 1025px) ── */
      @media (min-width: 1025px) {
        .vw-panel.vw-fullscreen {
          position: fixed;
          bottom: 0; right: 0; top: auto; left: auto;
          width: 100vw;
          height: 100vh; height: 100dvh;
          max-height: 100vh; max-height: 100dvh;
          border-radius: 0; z-index: 9991;
          transition: transform 0.4s cubic-bezier(0.4,0,0.2,1), opacity 0.4s cubic-bezier(0.4,0,0.2,1);
        }

        .vw-panel.vw-fullscreen .vw-fullscreen-btn {
          position: fixed; top: 16px; right: 72px; z-index: 9992;
        }

        .vw-panel.vw-fullscreen .vw-close-btn {
          position: fixed; top: 16px; right: 16px; z-index: 9992;
          background: rgba(220,38,38,0.2); color: #ef4444;
        }

        .vw-panel.vw-fullscreen .vw-close-btn:hover {
          background: rgba(220,38,38,0.3); color: #f87171;
        }

        .vw-panel.vw-fullscreen .vw-header {
          padding-top: 16px; padding-right: 120px;
        }
      }

      /* ── Reduced motion ── */
      @media (prefers-reduced-motion: reduce) {
        .vw-toggle::before, .vw-toggle::after { animation: none; }
        .vw-msg { animation: none; }
        .vw-typing__dots span { animation: none; opacity: 1; transform: none; }
        .vw-panel, .vw-toggle { transition: none; }
      }
    `;
    document.head.appendChild(s);
  }

  // ─── Event listeners ─────────────────────────────────────────────────────

  function bindEvents() {
    elements.toggleBtn = document.getElementById(WIDGET_ID + '-btn');
    elements.closeBtn = document.querySelector('#' + WIDGET_ID + ' .vw-close-btn');
    elements.fullBtn = document.querySelector('#' + WIDGET_ID + ' .vw-fullscreen-btn');
    elements.resetBtn = document.querySelector('#' + WIDGET_ID + ' .vw-reset-btn');
    elements.panel = document.getElementById(WIDGET_ID + '-panel');
    elements.form = document.getElementById(WIDGET_ID + '-form');
    elements.input = document.getElementById(WIDGET_ID + '-input');
    elements.sendBtn = document.querySelector('#' + WIDGET_ID + ' .vw-send-btn');
    elements.messages = document.getElementById(WIDGET_ID + '-messages');
    elements.typing = document.getElementById(WIDGET_ID + '-typing');

    elements.toggleBtn.addEventListener('click', toggleChat);
    elements.closeBtn.addEventListener('click', toggleChat);
    elements.fullBtn.addEventListener('click', toggleFullscreen);
    elements.resetBtn.addEventListener('click', resetConversation);
    elements.form.addEventListener('submit', handleSubmit);
    elements.input.addEventListener('input', function () {
      elements.sendBtn.disabled = elements.input.value.trim() === '';
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen) {
        isFullscreen ? toggleFullscreen() : toggleChat();
      }
    });
  }

  // ─── Toggle principal ────────────────────────────────────────────────────

  function toggleChat() {
    isOpen = !isOpen;
    storageSet('isOpen', isOpen ? '1' : '0');
    elements.toggleBtn.classList.toggle('active', isOpen);
    elements.toggleBtn.setAttribute('aria-expanded', String(isOpen));
    elements.panel.classList.toggle('active', isOpen);
    elements.panel.setAttribute('aria-hidden', String(!isOpen));

    if (isOpen) {
      loadMarkedLazy();
      document.body.style.overflow = 'hidden';
      document.body.style.touchAction = 'none';
      // En móvil y tablet, abrir en fullscreen automáticamente
      if (window.innerWidth <= 1024 && !isFullscreen) {
        isFullscreen = true;
        elements.panel.classList.add('vw-fullscreen');
        updateFullscreenIcon(true);
      }
      setTimeout(function () { elements.input.focus(); }, 100);
    } else {
      document.body.style.overflow = '';
      document.body.style.touchAction = '';
      if (isFullscreen) {
        isFullscreen = false;
        elements.panel.classList.remove('vw-fullscreen');
        updateFullscreenIcon(false);
      }
      elements.toggleBtn.focus();
    }
  }

  function toggleFullscreen() {
    isFullscreen = !isFullscreen;
    elements.panel.classList.toggle('vw-fullscreen', isFullscreen);
    updateFullscreenIcon(isFullscreen);
    elements.fullBtn.setAttribute('aria-label', isFullscreen ? 'Salir de pantalla completa' : 'Expandir');
    elements.fullBtn.setAttribute('title', isFullscreen ? 'Contraer' : 'Expandir');
  }

  // ─── Reiniciar conversación ──────────────────────────────────────────────

  function resetConversation() {
    // Limpiar storage
    storageSet('messages', '[]');
    sessionId = generateId('session');
    storageSet('sessionId', sessionId);
    messageHistory = [];

    // Limpiar DOM y mostrar bienvenida
    elements.messages.innerHTML = '';
    var welcomeDiv = document.createElement('div');
    welcomeDiv.className = 'vw-msg vw-msg--bot';
    welcomeDiv.innerHTML =
      '<div class="vw-msg__content"><p>' + CONFIG.welcomeMessage + '</p></div>' +
      '<span class="vw-msg__time">' + getCurrentTime() + '</span>';
    elements.messages.appendChild(welcomeDiv);
    scrollToBottom(elements.messages);

    // Animación sutil en el ícono del botón
    var svgEl = elements.resetBtn.querySelector('svg');
    if (svgEl) {
      svgEl.style.transform = 'rotate(-360deg)';
      setTimeout(function () { svgEl.style.transform = ''; }, 550);
    }

    elements.input.focus();
  }

  function updateFullscreenIcon(full) {
    elements.fullBtn.innerHTML = full
      ? '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/></svg>'
      : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>';
  }

  // ─── Mensajes ────────────────────────────────────────────────────────────

  function addMessage(text, sender, isError) {
    var div = document.createElement('div');
    div.className = 'vw-msg vw-msg--' + sender + (isError ? ' vw-msg--error' : '');

    var safe = sanitizeText(text);
    var md = renderMarkdown(safe);
    var linked = md.replace(
      /(https?:\/\/[^\s&<>"']+)/g,
      '<a href="$1" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline;">$1</a>'
    );

    div.innerHTML =
      '<div class="vw-msg__content">' + linked + '</div>' +
      '<span class="vw-msg__time">' + getCurrentTime() + '</span>';

    elements.messages.appendChild(div);
    scrollToBottom(elements.messages);
    messageHistory.push({ sender: sender, text: text, time: new Date(), isError: !!isError });
    saveMessages();
  }

  // ─── Typing indicator ────────────────────────────────────────────────────

  function showTyping() {
    isTyping = true;
    elements.typing.classList.add('active');
    elements.typing.setAttribute('aria-hidden', 'false');
    elements.typing.style.display = 'block';
    scrollToBottom(elements.messages);
  }

  function hideTyping() {
    isTyping = false;
    elements.typing.classList.remove('active');
    elements.typing.setAttribute('aria-hidden', 'true');
    elements.typing.style.display = 'none';
  }

  // ─── Webhook ─────────────────────────────────────────────────────────────

  async function sendToWebhook(message, retryCount) {
    retryCount = retryCount || 0;
    try {
      var payload = { message: message, sessionId: sessionId, source: CONFIG.source };
      var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var timeoutId = controller
        ? setTimeout(function () { controller.abort(); }, 30000)
        : null;

      var opts = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        mode: 'cors',
        body: JSON.stringify(payload)
      };
      if (controller) opts.signal = controller.signal;

      var response = await fetch(CONFIG.webhookUrl, opts);
      if (timeoutId) clearTimeout(timeoutId);
      if (!response.ok) throw new Error('HTTP ' + response.status);

      var ct = response.headers.get('content-type');
      var data;
      if (ct && ct.includes('application/json')) {
        data = await response.json();
      } else {
        var txt = await response.text();
        try { data = JSON.parse(txt); } catch (e) { data = { response: txt }; }
      }
      return data;
    } catch (err) {
      if (retryCount < CONFIG.maxRetries) {
        await new Promise(function (r) { setTimeout(r, CONFIG.retryDelay); });
        return sendToWebhook(message, retryCount + 1);
      }
      throw err;
    }
  }

  function extractResponse(data) {
    if (!data) return null;
    if (data.response) return data.response;
    if (data.output) { return typeof data.output === 'string' ? data.output : (data.output.message || data.output.text || null); }
    if (data.message) return data.message;
    if (data.text) return data.text;
    if (data.answer) return data.answer;
    if (data.reply) return data.reply;
    if (typeof data === 'string') return data;
    for (var k of ['result', 'data', 'content', 'body', 'value']) {
      if (data[k]) return typeof data[k] === 'string' ? data[k] : JSON.stringify(data[k]);
    }
    return null;
  }

  // ─── Submit handler ──────────────────────────────────────────────────────

  async function handleSubmit(e) {
    e.preventDefault();
    var msg = elements.input.value.trim();
    if (!msg || isTyping) return;

    addMessage(msg, 'user');
    elements.input.value = '';
    elements.sendBtn.disabled = true;

    var typingDelay = new Promise(function (r) { setTimeout(r, 900); });
    var webhookPromise = sendToWebhook(msg);

    await typingDelay;
    showTyping();

    try {
      var data = await webhookPromise;
      hideTyping();
      var reply = extractResponse(data);
      addMessage(reply || 'Lo siento, no pude procesar tu pregunta. Inténtalo de nuevo.', 'bot');
    } catch (err) {
      hideTyping();
      console.error('[VeltixWidget] Error sending message', err);
      addMessage('Hubo un error de conexión. Por favor, intenta de nuevo más tarde.', 'bot', true);
    }
  }

  // ─── API pública ─────────────────────────────────────────────────────────

  var VeltixWidget = {
    /**
     * Inicializa el widget con la configuración del baseType indicado.
     * @param {string} baseType - Ej: 'laboral', 'imss', 'dental', etc.
     * @param {Object} overrides - Opciones opcionales para sobreescribir la config.
     */
    init: function (baseType, overrides) {
      var base = BASE_CONFIGS[baseType] || {};
      CONFIG = Object.assign({}, DEFAULT_CONFIG, base, overrides || {});

      // Reutilizar sessionId persistido o generar uno nuevo
      var storedSession = storageGet('sessionId');
      sessionId = storedSession || generateId(baseType || 'session');
      if (!storedSession) storageSet('sessionId', sessionId);

      WIDGET_ID = generateId('vw');
      isTyping = false;
      isFullscreen = false;
      // Cargar historial y estado abierto/cerrado desde sessionStorage
      messageHistory = loadMessages();
      isOpen = storageGet('isOpen') === '1';
      elements = {};

      onReady(createWidget);
    },

    /**
     * Cierra el widget programáticamente.
     */
    close: function () {
      if (isOpen) toggleChat();
    },

    /**
     * Abre el widget programáticamente.
     */
    open: function () {
      if (!isOpen) toggleChat();
    }
  };

  global.VeltixWidget = VeltixWidget;

})(window);
