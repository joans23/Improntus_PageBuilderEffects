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

## Estructura

- `CHANGELOG.md`: historial de cambios del módulo.
- `registration.php`: registra el módulo.
- `etc/module.xml`: declara el módulo y su dependencia con `Magento_PageBuilder`.
- `view/adminhtml/pagebuilder/content_type/*.xml`: extiende los content types nativos para persistir atributos frontend.
- `view/adminhtml/ui_component/pagebuilder_*_form.xml`: agrega el fieldset de configuración en los formularios de Page Builder.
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
