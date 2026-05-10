define([], function () {
    'use strict';

    var effectSelector = '[data-pb-effect]';
    var swipeDragSelector = '[data-pb-swipe-drag-enabled="1"]';
    var selector = effectSelector + ', ' + swipeDragSelector;
    var initializedAttribute = 'data-pb-effect-initialized';
    var readyAttribute = 'data-pb-effect-ready';
    var visibleClass = 'is-visible';
    var baseClass = 'pb-effect';
    var observer = null;
    var effectItems = [];
    var parallaxItems = [];
    var ticking = false;
    var swipeInitializedAttribute = 'data-pb-swipe-drag-initialized';

    function normalizeBoolean(value, defaultValue) {
        if (value === null || typeof value === 'undefined' || value === '') {
            return defaultValue;
        }

        return value === true || value === 'true' || value === '1' || value === 1;
    }

    function normalizeTime(value, fallback) {
        if (!value) {
            return fallback;
        }

        if (/^\d+(\.\d+)?$/.test(value)) {
            return value + 'ms';
        }

        return value;
    }

    function normalizePositiveNumber(value, fallback) {
        var parsed = parseFloat(value);

        if (!isFinite(parsed) || parsed <= 0) {
            return fallback;
        }

        return parsed;
    }

    function normalizeCssLength(value, fallback) {
        var normalized = String(value || '').trim();

        if (!normalized) {
            return fallback;
        }

        if (/^\d+(\.\d+)?$/.test(normalized)) {
            return normalized + 'px';
        }

        if (/^\d+(\.\d+)?(px|%)$/i.test(normalized)) {
            return normalized;
        }

        return fallback;
    }

    function getSwipeDragGapOffset(gap, items) {
        var match;
        var offset;

        if (items <= 1) {
            return '0px';
        }

        match = String(gap).match(/^(\d+(?:\.\d+)?)(px|%)$/i);

        if (!match) {
            return '0px';
        }

        offset = parseFloat(match[1]) * ((items - 1) / items);

        return parseFloat(offset.toFixed(4)) + match[2].toLowerCase();
    }

    function getEffectType(element) {
        return (element.getAttribute('data-pb-effect') || '').replace(/_/g, '-');
    }

    function isSwipeDragEffect(element) {
        return getEffectType(element) === 'swipe-drag';
    }

    function isSwipeDragEnabled(element) {
        return normalizeBoolean(element.getAttribute('data-pb-swipe-drag-enabled'), false) ||
            isSwipeDragEffect(element);
    }

    function setEffectStyles(element) {
        var delay = normalizeTime(element.getAttribute('data-pb-effect-delay'), '0ms');
        var duration = normalizeTime(element.getAttribute('data-pb-effect-duration'), '600ms');

        element.style.setProperty('--pb-effect-delay', delay);
        element.style.setProperty('--pb-effect-duration', duration);
    }

    function applyEffectClasses(element) {
        var effectType = getEffectType(element);

        element.classList.add(baseClass);

        if (effectType) {
            element.classList.add(baseClass + '--' + effectType);
        }
    }

    function trackParallax(element) {
        if (getEffectType(element) !== 'parallax-soft' || parallaxItems.indexOf(element) !== -1) {
            return;
        }

        parallaxItems.push(element);
    }

    function trackEffect(element) {
        if (effectItems.indexOf(element) !== -1) {
            return;
        }

        effectItems.push(element);
    }

    function isSliderElement(element) {
        return element.getAttribute('data-content-type') === 'slider' ||
            element.classList.contains('pagebuilder-slider');
    }

    function isSliderReady(element) {
        return !isSliderElement(element) || element.classList.contains('slick-initialized');
    }

    function getSwipeDragTarget(element) {
        return element.querySelector('[data-element="inner"]') || element;
    }

    function hasHorizontalOverflow(element) {
        return element.scrollWidth > element.clientWidth + 1;
    }

    function setSwipeDragStyles(element) {
        var desktopItems = normalizePositiveNumber(
            element.getAttribute('data-pb-swipe-drag-desktop-items'),
            4
        );
        var tabletItems = normalizePositiveNumber(
            element.getAttribute('data-pb-swipe-drag-tablet-items'),
            3
        );
        var mobileItems = normalizePositiveNumber(
            element.getAttribute('data-pb-swipe-drag-mobile-items'),
            1
        );
        var itemGap = normalizeCssLength(
            element.getAttribute('data-pb-swipe-drag-item-gap'),
            '0px'
        );

        element.style.setProperty('--pb-swipe-drag-desktop-items', desktopItems);
        element.style.setProperty('--pb-swipe-drag-tablet-items', tabletItems);
        element.style.setProperty('--pb-swipe-drag-mobile-items', mobileItems);
        element.style.setProperty('--pb-swipe-drag-item-gap', itemGap);
        element.style.setProperty('--pb-swipe-drag-desktop-gap-offset', getSwipeDragGapOffset(itemGap, desktopItems));
        element.style.setProperty('--pb-swipe-drag-tablet-gap-offset', getSwipeDragGapOffset(itemGap, tabletItems));
        element.style.setProperty('--pb-swipe-drag-mobile-gap-offset', getSwipeDragGapOffset(itemGap, mobileItems));
    }

    function initSwipeDrag(element) {
        var target = getSwipeDragTarget(element);
        var startX = 0;
        var startY = 0;
        var startScrollLeft = 0;
        var isPointerDown = false;
        var isDragging = false;
        var didDrag = false;
        var dragThreshold = 8;
        var clickCancelThreshold = 12;
        var dragDistance = 0;
        var suppressClickUntil = 0;

        if (target.getAttribute(swipeInitializedAttribute)) {
            return;
        }

        element.classList.add('pb-swipe-drag');
        setSwipeDragStyles(element);
        element.setAttribute(readyAttribute, '1');
        element.classList.add(visibleClass);
        target.setAttribute(swipeInitializedAttribute, '1');

        target.addEventListener('dragstart', function (event) {
            event.preventDefault();
        });

        target.addEventListener('pointerdown', function (event) {
            if (event.button !== 0 || !hasHorizontalOverflow(target)) {
                return;
            }

            isPointerDown = true;
            isDragging = false;
            didDrag = false;
            dragDistance = 0;
            startX = event.clientX;
            startY = event.clientY;
            startScrollLeft = target.scrollLeft;
        });

        target.addEventListener('pointermove', function (event) {
            var deltaX;
            var deltaY;

            if (!isPointerDown) {
                return;
            }

            deltaX = event.clientX - startX;
            deltaY = event.clientY - startY;
            dragDistance = Math.max(dragDistance, Math.abs(deltaX));

            if (!isDragging && dragDistance < dragThreshold) {
                return;
            }

            if (!isDragging && Math.abs(deltaY) >= Math.abs(deltaX)) {
                return;
            }

            isDragging = true;
            element.classList.add('is-dragging');

            if (target.setPointerCapture && !target.hasPointerCapture(event.pointerId)) {
                target.setPointerCapture(event.pointerId);
            }

            target.scrollLeft = startScrollLeft - deltaX;
            didDrag = dragDistance > clickCancelThreshold &&
                Math.abs(target.scrollLeft - startScrollLeft) > clickCancelThreshold;

            if (didDrag) {
                event.preventDefault();
            }
        });

        function stopDragging(event) {
            if (!isPointerDown) {
                return;
            }

            isPointerDown = false;
            isDragging = false;
            element.classList.remove('is-dragging');

            if (didDrag) {
                suppressClickUntil = Date.now() + 250;
            }

            if (event && target.releasePointerCapture && target.hasPointerCapture(event.pointerId)) {
                target.releasePointerCapture(event.pointerId);
            }
        }

        target.addEventListener('pointerup', stopDragging);
        target.addEventListener('pointercancel', stopDragging);
        target.addEventListener('pointerleave', stopDragging);

        target.addEventListener('click', function (event) {
            if (!didDrag || Date.now() > suppressClickUntil) {
                didDrag = false;
                dragDistance = 0;
                return;
            }

            didDrag = false;
            dragDistance = 0;
            event.preventDefault();
            event.stopPropagation();
        }, true);
    }

    function isElementInViewport(element) {
        var rect = element.getBoundingClientRect();
        var viewportHeight = window.innerHeight || document.documentElement.clientHeight;
        var viewportWidth = window.innerWidth || document.documentElement.clientWidth;
        var visibleHeight = Math.min(rect.bottom, viewportHeight) - Math.max(rect.top, 0);
        var visibleWidth = Math.min(rect.right, viewportWidth) - Math.max(rect.left, 0);
        var thresholdHeight = Math.max(rect.height * 0.15, 1);

        return visibleHeight >= thresholdHeight && visibleWidth > 0;
    }

    function isElementOutsideViewport(element) {
        var rect = element.getBoundingClientRect();
        var viewportHeight = window.innerHeight || document.documentElement.clientHeight;
        var viewportWidth = window.innerWidth || document.documentElement.clientWidth;
        var buffer = 80;

        return rect.bottom < -buffer ||
            rect.top > viewportHeight + buffer ||
            rect.right < -buffer ||
            rect.left > viewportWidth + buffer;
    }

    function updateEffects() {
        effectItems = effectItems.filter(function (element) {
            return document.documentElement.contains(element);
        });

        effectItems.forEach(function (element) {
            var once = normalizeBoolean(element.getAttribute('data-pb-effect-once'), true);

            if (!element.getAttribute(readyAttribute)) {
                return;
            }

            if (isElementInViewport(element)) {
                element.classList.add(visibleClass);
                return;
            }

            if (!once && isElementOutsideViewport(element)) {
                element.classList.remove(visibleClass);
            }
        });
    }

    function updateParallax() {
        var viewportHeight = window.innerHeight || document.documentElement.clientHeight;

        parallaxItems = parallaxItems.filter(function (element) {
            return document.documentElement.contains(element);
        });

        parallaxItems.forEach(function (element) {
            var rect = element.getBoundingClientRect();
            var centerOffset = rect.top + (rect.height / 2) - (viewportHeight / 2);
            var progress = centerOffset / viewportHeight;
            var movement = Math.max(Math.min(progress * -36, 24), -24);

            element.style.setProperty('--pb-effect-parallax-y', movement.toFixed(2) + 'px');
        });

        ticking = false;
    }

    function updateFrame() {
        updateEffects();
        updateParallax();
    }

    function requestFrameUpdate() {
        if (ticking || (!effectItems.length && !parallaxItems.length)) {
            return;
        }

        ticking = true;
        window.requestAnimationFrame(updateFrame);
    }

    function onIntersect(entries) {
        entries.forEach(function (entry) {
            var element = entry.target;
            var once = normalizeBoolean(element.getAttribute('data-pb-effect-once'), true);
            var isIntersecting = entry.isIntersecting || entry.intersectionRatio > 0;

            if (!element.getAttribute(readyAttribute)) {
                return;
            }

            if (isIntersecting) {
                element.classList.add(visibleClass);

                if (once && observer) {
                    observer.unobserve(element);
                }

                return;
            }

            if (!once && isElementOutsideViewport(element)) {
                element.classList.remove(visibleClass);
            }
        });
    }

    function markElementReady(element) {
        window.requestAnimationFrame(function () {
            window.requestAnimationFrame(function () {
                element.setAttribute(readyAttribute, '1');
                requestFrameUpdate();
            });
        });
    }

    function scheduleElementUpdate(element, attempt) {
        attempt = attempt || 0;

        if (!document.documentElement.contains(element)) {
            return;
        }

        if (isSliderReady(element) || attempt >= 80) {
            markElementReady(element);
            return;
        }

        window.setTimeout(function () {
            scheduleElementUpdate(element, attempt + 1);
        }, 50);
    }

    function initElement(element) {
        var hasEffect = element.hasAttribute('data-pb-effect');
        var enabled = hasEffect && normalizeBoolean(element.getAttribute('data-pb-effect-enabled'), true);
        var swipeDragEnabled = isSwipeDragEnabled(element);

        if (swipeDragEnabled) {
            initSwipeDrag(element);
        }

        if (!enabled || element.getAttribute(initializedAttribute) || isSwipeDragEffect(element)) {
            return;
        }

        element.setAttribute(initializedAttribute, '1');
        setEffectStyles(element);
        applyEffectClasses(element);

        trackEffect(element);
        trackParallax(element);

        if (observer) {
            observer.observe(element);
        }

        scheduleElementUpdate(element);
    }

    function init(context) {
        var root = context || document;
        var elements = root.querySelectorAll ? root.querySelectorAll(selector) : [];

        if (root.nodeType === 1 && root.matches && root.matches(selector)) {
            initElement(root);
        }

        Array.prototype.forEach.call(elements, initElement);
        requestFrameUpdate();
    }

    function bindMutationObserver() {
        if (!('MutationObserver' in window)) {
            return;
        }

        new MutationObserver(function (mutations) {
            mutations.forEach(function (mutation) {
                Array.prototype.forEach.call(mutation.addedNodes, function (node) {
                    if (node.nodeType !== 1) {
                        return;
                    }

                    if (node.matches && node.matches(selector)) {
                        initElement(node);
                    }

                    init(node);
                });
            });
        }).observe(document.documentElement, {
            childList: true,
            subtree: true
        });
    }

    function boot() {
        if ('IntersectionObserver' in window) {
            observer = new IntersectionObserver(onIntersect, {
                root: null,
                rootMargin: '0px 0px -10% 0px',
                threshold: 0.15
            });
        }

        init(document);
        bindMutationObserver();

        window.addEventListener('scroll', requestFrameUpdate, {passive: true});
        window.addEventListener('resize', requestFrameUpdate);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }

    return {
        init: init
    };
});
