# Estrategia Digital y Contenido Premium: SINK-SA 2026

Este documento integra la investigación de mercado de clase mundial, los parámetros técnicos de animación y el copywriting editorial para el nuevo ecosistema digital de SINK-SA.

---

## 1. Parámetros de Animación "Scroll Hero"
Para la sección principal, se utilizará una secuencia de imágenes (video scrubbing) que evoluciona según el desplazamiento del usuario.

* **Duración:** [6–8] segundos.
* **Relación de aspecto:** [16:9].
* **Frecuencia de cuadros:** 24 fps (optimizado para look cinematográfico).
* **Control de Calidad:** Sin saltos (no jitter), sin distorsión de la estructura y fidelidad absoluta a los renders de referencia.
* **Comando de Extracción (FFmpeg):** `ffmpeg -i Product_design_transformation_video_Sinksa.mp4 -vf fps=24 -c:v libwebp -q:v 80 frame_%04d.webp`

---

## 2. Benchmarking: Referentes de Clase Mundial
Análisis de empresas líderes que definen el estándar de diseño industrial y técnico.

| Empresa | Origen | Valor para SINK-SA |
| :--- | :--- | :--- |
| **Officine Gullo** | Italia | Narrativa de materiales nobles y segmentación de audiencias. |
| **Abimis** | Italia | Enfoque en higiene absoluta y diseño de "curvas sanitarias". |
| **Kewaunee** | EE.UU. | Autoridad normativa y validación para sectores de salud y laboratorios. |
| **Gaggenau** | Alemania | Estética minimalista e iluminación dramática sobre acero inoxidable. |
| **Target Catering** | Reino Unido | Enfoque en eficiencia energética y validación de ingeniería local. |

---

## 3. Propuesta de Copywriting Editorial
**Tono:** Español, editorial, industrial-elegante. Minimalismo con autoridad técnica.

### Home: Bloque Manifiesto
> **El acero como solución arquitectónica.**
> La precisión no es una opción, es nuestra materia prima. En SINK-SA, transformamos el acero inoxidable en sistemas de alta especialización donde la higiene y la ingeniería convergen. No fabricamos mobiliario; diseñamos entornos de alto rendimiento para quienes no aceptan el error.

### Proyectos (Portafolio Seleccionado)
* **Centro Culinario Global – CDMX (2025):** Configuración integral de bloques de cocción de alto flujo y sistemas de extracción inteligente en acero AISI 304.
* **Hospital de Alta Especialidad – Querétaro (2024):** Mobiliario clínico con soldadura continua y curvas sanitarias para entornos de bioseguridad nivel 3.
* **Corporativo Tecnológico – Monterrey (2025):** Estaciones de preparación modular con acabados orbitales para uso intensivo.

### Ingeniería (Nuestra Planta)
* **Precisión CNC:** Uso de tecnología de corte láser y doblado de alta precisión.
* **Especificaciones:** Trabajo en espesores de $1.2 \ mm$ a $3 \ mm$ para robustez garantizada.
* **Cumplimiento:** Procesos alineados a normativas NSF y Distintivo H.

### Journal (Artículos Técnicos)
1. **La ciencia del acero AISI 304:** Prevención de porosidad y focos bacterianos.
2. **Ergonomía en la línea de calor:** Optimización del flujo de trabajo industrial.
3. **Acabados PVD:** Estética de color sin comprometer la resistencia química.

### Contacto (Conversión Consultiva)
**Iniciemos la ingeniería.** Hablemos de su próximo desafío técnico.
* **Microcopy del Formulario:** Campos para "Tipo de Industria" (Salud, Hotelería, Restauración, Corporativo) y "Presupuesto del Proyecto" para filtrado de leads calificados.

---

## 4. Próximos Pasos Recomendados
1. Generar la secuencia de imágenes WebP utilizando el comando FFmpeg proporcionado.
2. Implementar el código JavaScript (GSAP ScrollTrigger) para vincular los frames al scroll de la página.
3. Entregar el bloque de copywriting al equipo de diseño para asegurar que el texto y el espacio en blanco respeten la jerarquía visual premium.