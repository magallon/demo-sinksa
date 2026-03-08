# Sink-SA — Demo Website

Sitio web demo para **Sink-SA** (sinksa.com.mx), fabricante y distribuidor de equipamiento en acero inoxidable para cocinas industriales, sector alimenticio y hospitalario. Desarrollado por [Vantus](https://vantus.io).

## Stack

- HTML5 + CSS3 + JavaScript vanilla — sin frameworks, sin build step
- Tailwind CSS via CDN
- Canvas scroll-driven (192 frames WebP) para hero animado
- Chat widget IA (Veltix) conectado a agente n8n

## Páginas

| Archivo | Descripción |
|---------|-------------|
| `index.html` | Homepage principal |
| `index2.html` | Homepage con hero scroll-driven + cortina animada |
| `productos.html` | Catálogo de productos con filtros |
| `nosotros.html` | Nosotros + formulario de contacto |
| `detalle-producto.html` | Página de detalle de producto |

## Estructura

```
Sink-sa/
├── index.html
├── index2.html
├── productos.html
├── nosotros.html
├── detalle-producto.html
└── src/
    ├── css/
    │   └── custom.css
    ├── js/
    │   ├── main.js
    │   ├── chat-widget.js
    │   └── marked.min.js
    └── assets/
        ├── images/
        └── video/
            ├── frames/          # 192 frames desktop (WebP)
            └── frames-mobile/   # 192 frames mobile (WebP)
```

## Uso

Abrir cualquier `.html` directamente en el navegador — no requiere servidor ni dependencias.
