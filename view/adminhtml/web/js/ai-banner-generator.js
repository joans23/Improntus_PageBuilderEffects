require([
    'jquery',
    'Magento_Ui/js/modal/modal',
    'mage/translate',
    'domReady!'
], function ($, modal, $t) {
    'use strict';

    var markerSelector = '[name$="[ai_banner_copy_placeholder]"]';
    var modalSelector = '#improntus-ai-banner-generator-modal';
    var endpointPath = 'pagebuilder_effects/ai/bannerGenerate';
    var initializedAttribute = 'data-improntus-ai-initialized';

    function escapeHtml(value) {
        return String(value || '').replace(/[&<>"']/g, function (character) {
            return {
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                '\'': '&#039;'
            }[character];
        });
    }

    function stripTags(value) {
        return String(value || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
    }

    function getEndpointUrl() {
        var baseUrl = window.BASE_URL || '/';
        var formKey = window.FORM_KEY || $('input[name="form_key"]').first().val() || '';
        var url = baseUrl.replace(/\/$/, '') + '/' + endpointPath;

        return formKey ? url + '?form_key=' + encodeURIComponent(formKey) : url;
    }

    function getFormScope($marker) {
        return $marker.closest('.modal-content, .pagebuilder-content-type, form, body');
    }

    function setFieldValue($scope, names, value) {
        var sanitizedValue = stripTags(value);
        var field = null;

        names.some(function (name) {
            var selector = '[name$="[' + name + ']"]';
            field = $scope.find(selector).filter(':visible').first();

            if (!field.length) {
                field = $(selector).filter(':visible').first();
            }

            return field.length > 0;
        });

        if (!field || !field.length) {
            return false;
        }

        field.val(sanitizedValue).trigger('change').trigger('keyup');

        return true;
    }

    function applyVariant($scope, variant) {
        var message = [variant.title, variant.subtitle].filter(Boolean).join('\n');
        var applied = false;

        applied = setFieldValue($scope, ['message'], message) || applied;
        applied = setFieldValue($scope, ['button_text'], variant.button_text) || applied;
        applied = setFieldValue($scope, ['alt'], variant.alt_text) || applied;
        applied = setFieldValue($scope, ['title_attribute'], variant.seo_title || variant.title) || applied;

        return applied;
    }

    function copyVariant(variant) {
        var text = [
            'Title: ' + stripTags(variant.title),
            'Subtitle: ' + stripTags(variant.subtitle),
            'Button: ' + stripTags(variant.button_text),
            'Alt text: ' + stripTags(variant.alt_text),
            'SEO title: ' + stripTags(variant.seo_title),
            'SEO description: ' + stripTags(variant.seo_description)
        ].join('\n');

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text);
            return;
        }

        $('<textarea />').val(text).appendTo('body').select();
        document.execCommand('copy');
        $('textarea').last().remove();
    }

    function getModalHtml() {
        return '' +
            '<div id="improntus-ai-banner-generator-modal" style="display:none">' +
            '  <form class="improntus-ai-banner-form admin__fieldset">' +
            '    <div class="admin__field"><label class="admin__field-label">' + escapeHtml($t('Producto o categoría')) + '</label><div class="admin__field-control"><input class="admin__control-text" name="product_or_category" type="text"></div></div>' +
            '    <div class="admin__field"><label class="admin__field-label">' + escapeHtml($t('Tipo de campaña')) + '</label><div class="admin__field-control"><input class="admin__control-text" name="campaign_type" type="text" placeholder="Cyber Monday, lanzamiento, temporada"></div></div>' +
            '    <div class="admin__field"><label class="admin__field-label">' + escapeHtml($t('Tono')) + '</label><div class="admin__field-control"><input class="admin__control-text" name="tone" type="text" placeholder="neutral, comercial, premium"></div></div>' +
            '    <div class="admin__field"><label class="admin__field-label">' + escapeHtml($t('Público objetivo')) + '</label><div class="admin__field-control"><input class="admin__control-text" name="target_audience" type="text"></div></div>' +
            '    <div class="admin__field"><label class="admin__field-label">' + escapeHtml($t('Palabras clave')) + '</label><div class="admin__field-control"><input class="admin__control-text" name="keywords" type="text"></div></div>' +
            '    <div class="admin__field"><label class="admin__field-label">' + escapeHtml($t('Idioma')) + '</label><div class="admin__field-control"><input class="admin__control-text" name="language" type="text" placeholder="es"></div></div>' +
            '    <div class="admin__field"><label class="admin__field-label">' + escapeHtml($t('CTA')) + '</label><div class="admin__field-control"><input class="admin__control-text" name="call_to_action" type="text" placeholder="Comprar ahora"></div></div>' +
            '    <div class="admin__field"><label class="admin__field-label">' + escapeHtml($t('Cantidad de variantes')) + '</label><div class="admin__field-control"><input class="admin__control-text" name="variants_count" type="number" min="1" max="5" value="3"></div></div>' +
            '    <div class="messages"></div>' +
            '    <div class="improntus-ai-banner-results"></div>' +
            '  </form>' +
            '</div>';
    }

    function getModal() {
        var $modal = $(modalSelector);

        if ($modal.length) {
            return $modal;
        }

        $modal = $(getModalHtml()).appendTo('body');
        modal({
            type: 'slide',
            title: $t('Generar copy para banner con IA'),
            buttons: [
                {
                    text: $t('Generar variantes'),
                    class: 'action-primary improntus-ai-banner-submit',
                    click: function () {
                        submitGenerator($modal);
                    }
                },
                {
                    text: $t('Cerrar'),
                    class: 'action-secondary',
                    click: function () {
                        this.closeModal();
                    }
                }
            ]
        }, $modal);

        return $modal;
    }

    function readPayload($modal) {
        var payload = {};

        $modal.find('input').each(function () {
            payload[this.name] = $(this).val();
        });

        payload.variants_count = parseInt(payload.variants_count, 10) || 3;

        return payload;
    }

    function showMessage($modal, message, isError) {
        var className = isError ? 'message message-error error' : 'message message-success success';

        $modal.find('.messages').html('<div class="' + className + '"><div>' + escapeHtml(message) + '</div></div>');
    }

    function renderVariants($modal, variants) {
        var $results = $modal.find('.improntus-ai-banner-results');
        var $scope = $modal.data('bannerScope');

        $results.empty();

        variants.forEach(function (variant, index) {
            var $variant = $('<div class="admin__fieldset-wrapper improntus-ai-banner-variant" style="margin-top:16px;padding:16px;border:1px solid #ccc;"></div>');

            $variant.append('<strong>' + escapeHtml($t('Variante')) + ' ' + (index + 1) + '</strong>');
            $variant.append('<p><strong>Title:</strong> ' + escapeHtml(variant.title) + '</p>');
            $variant.append('<p><strong>Subtitle:</strong> ' + escapeHtml(variant.subtitle) + '</p>');
            $variant.append('<p><strong>Button:</strong> ' + escapeHtml(variant.button_text) + '</p>');
            $variant.append('<p><strong>Alt:</strong> ' + escapeHtml(variant.alt_text) + '</p>');
            $variant.append('<p><strong>SEO title:</strong> ' + escapeHtml(variant.seo_title) + '</p>');
            $variant.append('<p><strong>SEO description:</strong> ' + escapeHtml(variant.seo_description) + '</p>');

            $('<button type="button" class="action-default"><span>' + escapeHtml($t('Usar variante')) + '</span></button>')
                .on('click', function () {
                    if (applyVariant($scope, variant)) {
                        showMessage($modal, $t('La variante fue aplicada a los campos disponibles del banner.'), false);
                    } else {
                        showMessage($modal, $t('No se encontraron campos editables del banner. Usá Copiar variante.'), true);
                    }
                })
                .appendTo($variant);

            $('<button type="button" class="action-secondary" style="margin-left:8px"><span>' + escapeHtml($t('Copiar variante')) + '</span></button>')
                .on('click', function () {
                    copyVariant(variant);
                    showMessage($modal, $t('Variante copiada.'), false);
                })
                .appendTo($variant);

            $results.append($variant);
        });
    }

    function submitGenerator($modal) {
        var payload = readPayload($modal);
        var $button = $('.improntus-ai-banner-submit');

        $button.prop('disabled', true);
        showMessage($modal, $t('Generando variantes...'), false);

        $.ajax({
            url: getEndpointUrl(),
            type: 'POST',
            contentType: 'application/json',
            dataType: 'json',
            data: JSON.stringify({payload: payload})
        }).done(function (response) {
            if (!response || !response.variants || !response.variants.length) {
                showMessage($modal, $t('La IA no devolvió variantes válidas.'), true);
                return;
            }

            showMessage($modal, $t('Seleccioná una variante para aplicarla o copiarla.'), false);
            renderVariants($modal, response.variants);
        }).fail(function (xhr) {
            var message = $t('No se pudo generar el copy con IA.');

            if (xhr.responseJSON && xhr.responseJSON.message) {
                message = xhr.responseJSON.message;
            }

            showMessage($modal, message, true);
        }).always(function () {
            $button.prop('disabled', false);
        });
    }

    function attachButton(marker) {
        var $marker = $(marker);
        var $control;

        if ($marker.attr(initializedAttribute)) {
            return;
        }

        $marker.attr(initializedAttribute, '1');
        $control = $marker.closest('.admin__field-control');

        $('<button type="button" class="action-default improntus-ai-banner-open" style="margin-top:8px"><span>' + escapeHtml($t('Generar con IA')) + '</span></button>')
            .on('click', function () {
                var $modal = getModal();

                $modal.data('bannerScope', getFormScope($marker));
                $modal.find('.messages, .improntus-ai-banner-results').empty();
                $modal.modal('openModal');
            })
            .appendTo($control.length ? $control : $marker.parent());
    }

    function scan() {
        $(markerSelector).each(function () {
            attachButton(this);
        });
    }

    scan();

    if ('MutationObserver' in window) {
        new MutationObserver(scan).observe(document.body, {
            childList: true,
            subtree: true
        });
    }
});
