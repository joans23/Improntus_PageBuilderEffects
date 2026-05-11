# Changelog

All notable changes to `Improntus_PageBuilderEffects` will be documented in this file.

## [Unreleased]

### Changed

- Moved row `swipe-drag` from visual effect type to an independent `Enable Swipe / Drag` behavior.
- Persisted the row swipe behavior as `data-pb-swipe-drag-enabled`.
- Kept frontend compatibility for rows previously saved with `data-pb-effect="swipe-drag"`.
- Improved swipe/drag click detection so linked images and other anchors still open on normal clicks.

### Added

- Added AI Banner Copy Generator service, REST endpoint, adminhtml endpoint and Page Builder Banner modal integration.
- Added AI configuration fields for default model, default language and request timeout.
- Added structured AI response normalization for banner variants with length limits and HTML stripping.
- Added AI content generation base configuration with safe defaults.
- Added `Helper\Config` for AI configuration access.
- Added a decoupled `Model\Ai\Client` prepared to call an external endpoint through Magento Curl.
- Added a conceptual Page Builder Banner admin placeholder for future AI copy generation.
- Added desktop mouse drag and mobile touch-compatible horizontal scrolling for rows with `Enable Swipe / Drag`.
- Added no-wrap column track styling for Page Builder columns inside swipe/drag rows so horizontal overflow is generated.
- Added desktop, tablet, and mobile visible item count controls for swipe/drag rows.
- Added a configurable swipe/drag item gap that accepts pixel or percent values.
- Hid horizontal scrollbars for swipe/drag rows while keeping mouse drag and touch scrolling.

## [1.1.0] - 2026-05-10

### Added

- Added visual effects support for the Page Builder `slider` content type.
- Added `Visual Effects` fieldset to the Page Builder slider form.
- Added frontend persistence for slider `data-pb-effect-*` attributes.

### Fixed

- Delayed slider effect activation until Slick adds `slick-initialized`, preventing the animation from finishing while the slider is still `visibility: hidden`.
- Prevented initial render flashes by applying the effect initial state from CSS attribute selectors before JavaScript runs.
- Improved viewport handling so repeatable animations do not remove `is-visible` unless the element is clearly outside the viewport.
- Added a delayed readiness step so elements paint their initial state before `is-visible` triggers the transition.

## [1.0.0] - 2026-05-10

### Added

- Added visual effects support for Page Builder `row`, `column`, `banner`, `html`, and `image` content types.
- Added admin configuration fields:
  - `enable_effect`
  - `effect_type`
  - `animation_delay`
  - `animation_duration`
  - `animation_once`
- Added frontend effects:
  - `fade-in`
  - `fade-up`
  - `fade-down`
  - `zoom-in`
  - `slide-left`
  - `slide-right`
  - `parallax-soft`
- Added RequireJS frontend initializer without jQuery dependency.
- Added CSS variables for animation delay, duration, and soft parallax movement.
- Added `IntersectionObserver` based activation with fallback visibility handling.
