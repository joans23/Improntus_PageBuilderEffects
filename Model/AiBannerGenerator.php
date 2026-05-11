<?php

namespace Improntus\PageBuilderEffects\Model;

use Improntus\PageBuilderEffects\Api\AiBannerGeneratorInterface;
use Improntus\PageBuilderEffects\Helper\Config;
use Improntus\PageBuilderEffects\Model\Ai\Client;
use Magento\Framework\Exception\LocalizedException;

class AiBannerGenerator implements AiBannerGeneratorInterface
{
    const DEFAULT_VARIANTS_COUNT = 3;
    const MAX_VARIANTS_COUNT = 5;

    /**
     * @var Config
     */
    private $config;

    /**
     * @var Client
     */
    private $client;

    /**
     * @var array
     */
    private $fieldLimits = [
        'title' => 90,
        'subtitle' => 180,
        'button_text' => 35,
        'alt_text' => 120,
        'seo_title' => 70,
        'seo_description' => 160
    ];

    public function __construct(
        Config $config,
        Client $client
    ) {
        $this->config = $config;
        $this->client = $client;
    }

    /**
     * @param mixed[] $payload
     * @return mixed[]
     * @throws LocalizedException
     */
    public function generate(array $payload): array
    {
        $context = $this->sanitizePayload($payload);
        $request = [
            'model' => $this->resolveText($context['model'], $this->config->getDefaultModel(), 120),
            'prompt' => $this->buildPrompt($context),
            'context' => $context
        ];

        $response = $this->client->generateBannerCopy($request);
        $variants = $this->normalizeVariants($response, $context['variants_count']);

        if (!$variants) {
            throw new LocalizedException(__('AI response does not contain valid banner variants.'));
        }

        return ['variants' => $variants];
    }

    /**
     * @param array $payload
     * @return array
     */
    private function sanitizePayload(array $payload)
    {
        $variantsCount = isset($payload['variants_count']) ? (int)$payload['variants_count'] : self::DEFAULT_VARIANTS_COUNT;
        $variantsCount = max(1, min(self::MAX_VARIANTS_COUNT, $variantsCount));

        return [
            'product_or_category' => $this->sanitizeText(isset($payload['product_or_category']) ? $payload['product_or_category'] : '', 160),
            'campaign_type' => $this->sanitizeText(isset($payload['campaign_type']) ? $payload['campaign_type'] : '', 120),
            'tone' => $this->sanitizeText(isset($payload['tone']) ? $payload['tone'] : $this->config->getDefaultTone(), 80),
            'target_audience' => $this->sanitizeText(isset($payload['target_audience']) ? $payload['target_audience'] : '', 160),
            'keywords' => $this->sanitizeText(isset($payload['keywords']) ? $payload['keywords'] : '', 240),
            'language' => $this->sanitizeText(isset($payload['language']) ? $payload['language'] : $this->config->getDefaultLanguage(), 40),
            'call_to_action' => $this->sanitizeText(isset($payload['call_to_action']) ? $payload['call_to_action'] : '', 80),
            'variants_count' => $variantsCount,
            'model' => $this->sanitizeText(isset($payload['model']) ? $payload['model'] : $this->config->getDefaultModel(), 120)
        ];
    }

    /**
     * @param array $context
     * @return string
     */
    private function buildPrompt(array $context)
    {
        return implode("\n", [
            'Generate structured copy variants for a Magento Page Builder banner.',
            'Return JSON only. Do not return markdown. Do not include HTML.',
            'The JSON must have this shape: {"variants":[{"title":"","subtitle":"","button_text":"","alt_text":"","seo_title":"","seo_description":""}]}',
            'Respect these maximum lengths: title 90, subtitle 180, button_text 35, alt_text 120, seo_title 70, seo_description 160.',
            'Variants count: ' . $context['variants_count'],
            'Language: ' . $context['language'],
            'Tone: ' . $context['tone'],
            'Product or category: ' . $context['product_or_category'],
            'Campaign type: ' . $context['campaign_type'],
            'Target audience: ' . $context['target_audience'],
            'Keywords: ' . $context['keywords'],
            'Call to action: ' . $context['call_to_action']
        ]);
    }

    /**
     * @param array $response
     * @param int $limit
     * @return array
     */
    private function normalizeVariants(array $response, $limit)
    {
        $variants = [];

        if (!isset($response['variants']) || !is_array($response['variants'])) {
            return [];
        }

        foreach ($response['variants'] as $variant) {
            if (!is_array($variant)) {
                continue;
            }

            $normalized = [];

            foreach ($this->fieldLimits as $field => $maxLength) {
                $normalized[$field] = $this->sanitizeText(isset($variant[$field]) ? $variant[$field] : '', $maxLength);
            }

            if ($this->hasVariantContent($normalized)) {
                $variants[] = $normalized;
            }

            if (count($variants) >= $limit) {
                break;
            }
        }

        return $variants;
    }

    /**
     * @param array $variant
     * @return bool
     */
    private function hasVariantContent(array $variant)
    {
        foreach ($variant as $value) {
            if ($value !== '') {
                return true;
            }
        }

        return false;
    }

    /**
     * @param mixed $value
     * @param int $maxLength
     * @return string
     */
    private function sanitizeText($value, $maxLength)
    {
        $value = html_entity_decode((string)$value, ENT_QUOTES, 'UTF-8');
        $value = trim(preg_replace('/\s+/', ' ', strip_tags($value)));

        if (function_exists('mb_substr')) {
            return mb_substr($value, 0, $maxLength, 'UTF-8');
        }

        return substr($value, 0, $maxLength);
    }

    /**
     * @param string $value
     * @param string $fallback
     * @param int $maxLength
     * @return string
     */
    private function resolveText($value, $fallback, $maxLength)
    {
        $value = $this->sanitizeText($value, $maxLength);

        if ($value !== '') {
            return $value;
        }

        return $this->sanitizeText($fallback, $maxLength);
    }
}
