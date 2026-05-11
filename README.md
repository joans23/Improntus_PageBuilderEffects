# Improntus_PageBuilderEffects

Suite MVP de efectos visuales para Magento Page Builder.

## Alcance

- Agrega campos de configuración a `row`, `column`, `banner`, `html`, `image` y `slider`.
- Persiste la configuración como atributos `data-pb-effect-*` en el markup frontend.
- Persiste el comportamiento row swipe/drag como `data-pb-swipe-drag-enabled`.
- Carga un módulo RequireJS AMD sin jQuery.
- Usa `IntersectionObserver` para agregar `is-visible` al entrar en viewport.
- Usa variables CSS para delay, duration y desplazamiento suave de parallax.
- Usa eventos de puntero para habilitar drag horizontal en rows con overflow.
- Incluye una base de configuración y cliente desacoplado para futura generación de copy con IA.

## Campos

- `enable_effect`
- `effect_type`
- `animation_delay`
- `animation_duration`
- `animation_once`
- `enable_swipe_drag` (solo `row`, comportamiento independiente)
- `swipe_drag_desktop_items`
- `swipe_drag_tablet_items`
- `swipe_drag_mobile_items`
- `swipe_drag_item_gap`

## Efectos

- `fade-in`
- `fade-up`
- `fade-down`
- `zoom-in`
- `slide-left`
- `slide-right`
- `parallax-soft`

## Row Swipe / Drag

El comportamiento `swipe-drag` esta pensado para rows con contenido horizontal que genere `overflow-x`.

- Se activa desde el fieldset `Behaviors` con `Enable Swipe / Drag`.
- No depende de `Enable Effect`.
- Permite configurar cuantos elementos se ven por viewport: desktop, tablet y mobile.
- En desktop permite arrastrar horizontalmente con el mouse.
- En mobile permite desplazamiento horizontal con touch.
- No aplica fade ni transform de entrada; el row permanece visible y se comporta como contenedor desplazable.
- El drag se activa sobre el `inner` nativo del row cuando su contenido supera el ancho visible.
- En rows con Page Builder Columns, fuerza `column-group`/`column-line` a `nowrap` y asigna un ancho minimo por columna para generar overflow horizontal.
- Oculta la barra de scroll horizontal.

## AI Content Base

El módulo incluye una primera integración para generar copy estructurado de banners de Page Builder.

- Configuración en `Stores > Configuration > Improntus Extensions > Page Builder Effects > AI Content`.
- Defaults seguros en `etc/config.xml`: IA deshabilitada, endpoint vacío, API key vacía, tono `neutral`, idioma `es` y timeout `30`.
- `Helper/Config.php` centraliza la lectura de `enable_ai`, `api_endpoint`, `api_key`, `default_model`, `default_tone`, `default_language` y `request_timeout`.
- `Model/Ai/Client.php` consume el endpoint externo mediante `Magento\Framework\HTTP\Client\Curl`.
- `Model/AiBannerGenerator.php` sanea el payload, construye un prompt seguro y normaliza la respuesta.
- Endpoint REST: `POST /V1/improntus/pagebuilder-effects/ai/banner/generate`.
- Endpoint adminhtml para el modal de Page Builder: `pagebuilder_effects/ai/bannerGenerate`.
- No hay claves hardcodeadas.
- No se llama ninguna API externa si la IA no esta habilitada o si falta endpoint/API key.
- El formulario de Banner agrega un botón `Generar con IA` que abre un modal admin.
- La IA debe devolver JSON estructurado con `variants`; no se acepta HTML libre.
- Al seleccionar una variante, el admin JS intenta completar `message`, `button_text`, `alt` y `title_attribute`. Si no encuentra campos editables, deja la variante visible para copiar.

### Payload AI Banner

Campos aceptados:

- `product_or_category`
- `campaign_type`
- `tone`
- `target_audience`
- `keywords`
- `language`
- `call_to_action`
- `variants_count` (default `3`, máximo `5`)

Respuesta esperada del proveedor:

```json
{
  "variants": [
    {
      "title": "Renová tu descanso este Cyber Monday",
      "subtitle": "Colchones premium con descuentos exclusivos por tiempo limitado.",
      "button_text": "Comprar ahora",
      "alt_text": "Colchones premium en oferta",
      "seo_title": "Cyber Monday en colchones premium",
      "seo_description": "Encontrá colchones premium con descuentos exclusivos por tiempo limitado."
    }
  ]
}
```

Longitudes máximas normalizadas:

- `title`: 90
- `subtitle`: 180
- `button_text`: 35
- `alt_text`: 120
- `seo_title`: 70
- `seo_description`: 160

## Instalación

```bash
bin/magento module:enable Improntus_PageBuilderEffects
bin/magento setup:upgrade
bin/magento setup:di:compile
bin/magento setup:static-content:deploy -f
bin/magento cache:flush
```

## Prueba en Admin

1. Ir a Content > Pages o Content > Blocks.
2. Editar una página o bloque con Page Builder.
3. Agregar o editar uno de estos elementos: Row, Column, Banner, HTML Code, Image o Slider.
4. Abrir el fieldset `Visual Effects`.
5. Activar `Enable Effect`, elegir el efecto y configurar delay/duration.
6. Guardar y revisar el frontend. El elemento debe renderizar atributos como `data-pb-effect`, `data-pb-effect-delay`, `data-pb-effect-duration` y `data-pb-effect-once`.

Para `swipe-drag`, editar un Row y activar `Enable Swipe / Drag` en el fieldset `Behaviors`. El row debe renderizar `data-pb-swipe-drag-enabled="1"`.

## Prueba AI Banner Copy

1. Ir a `Stores > Configuration > Improntus Extensions > Page Builder Effects > AI Content`.
2. Activar `Enable AI`.
3. Configurar `API Endpoint`, `API Key`, `Default Model`, `Default Tone`, `Default Language` y `Request Timeout`.
4. Editar una página o bloque con Page Builder.
5. Agregar o editar un Banner.
6. Abrir el fieldset `AI Content` y presionar `Generar con IA`.
7. Completar el modal y generar variantes.
8. Seleccionar `Usar variante` para aplicar campos disponibles o `Copiar variante` para copiar el contenido.

Para probar el REST con token admin:

```bash
curl -X POST "https://example.com/rest/default/V1/improntus/pagebuilder-effects/ai/banner/generate" \
  -H "Authorization: Bearer ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"payload":{"product_or_category":"Colchones","campaign_type":"Cyber Monday","variants_count":3}}'
```

## Estructura

- `CHANGELOG.md`: historial de cambios del módulo.
- `registration.php`: registra el módulo.
- `etc/module.xml`: declara el módulo y su dependencia con `Magento_PageBuilder`.
- `etc/adminhtml/system.xml`: agrega configuración admin para la base de IA.
- `etc/config.xml`: define defaults seguros.
- `etc/webapi.xml`: expone el endpoint REST del generador AI Banner.
- `etc/adminhtml/routes.xml`: expone el endpoint adminhtml usado por el modal.
- `Api/AiBannerGeneratorInterface.php`: contrato del generador.
- `Helper/Config.php`: lee la configuración del módulo.
- `Model/Ai/Client.php`: cliente desacoplado para futuro consumo de API externa.
- `Model/AiBannerGenerator.php`: servicio del generador de copy para Banner.
- `view/adminhtml/pagebuilder/content_type/*.xml`: extiende los content types nativos para persistir atributos frontend.
- `view/adminhtml/ui_component/pagebuilder_*_form.xml`: agrega el fieldset de configuración en los formularios de Page Builder.
- `view/adminhtml/web/js/ai-banner-generator.js`: modal admin para generar y aplicar variantes de Banner.
- `view/frontend/requirejs-config.js`: carga automáticamente el JS frontend.
- `view/frontend/web/js/pagebuilder-effects.js`: inicializa efectos, observer y fallback.
- `view/frontend/web/css/source/_module.less`: estilos base de efectos.

## TODO de compatibilidad Page Builder

Los nombres nativos usados en Magento Page Builder 2.4.6 son:

- Content types: `row`, `column`, `banner`, `html`, `image`, `slider`.
- Appearances row: `contained`, `full-width`, `full-bleed`.
- Appearances column: `full-height`, `align-top`, `align-center`, `align-bottom`.
- Appearances banner: `collage-left`, `collage-centered`, `collage-right`, `poster`.
- Appearance image: `full-width`.
- Appearance html: `default`.
- Appearance slider: `default`.

TODO: si una instalación Adobe Commerce/Magento trae customizaciones o una versión de Page Builder con otros nombres de appearance, duplicar los atributos `data-pb-effect-*` en el XML del content type correspondiente.

TODO AI: el autocompletado del modal usa selectores de formulario nativos de Page Builder (`message`, `button_text`, `alt`, `title_attribute`). Si un proyecto customiza el formulario de Banner o cambia data scopes, extender el mapeo en `view/adminhtml/web/js/ai-banner-generator.js`.
