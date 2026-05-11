<?php

namespace Improntus\PageBuilderEffects\Model\Ai;

use Improntus\PageBuilderEffects\Helper\Config;
use Magento\Framework\Exception\LocalizedException;
use Magento\Framework\HTTP\Client\Curl;
use Magento\Framework\Serialize\Serializer\Json;

class Client
{
    /**
     * @var Config
     */
    private $config;

    /**
     * @var Curl
     */
    private $curl;

    /**
     * @var Json
     */
    private $json;

    public function __construct(
        Config $config,
        Curl $curl,
        Json $json
    ) {
        $this->config = $config;
        $this->curl = $curl;
        $this->json = $json;
    }

    /**
     * @param array $payload
     * @return array
     * @throws LocalizedException
     */
    public function generateBannerCopy(array $payload)
    {
        if (!$this->config->isAiEnabled()) {
            throw new LocalizedException(__('AI content generation is disabled.'));
        }

        if ($this->config->getApiEndpoint() === '') {
            throw new LocalizedException(__('AI API endpoint is not configured.'));
        }

        if ($this->config->getApiKey() === '') {
            throw new LocalizedException(__('AI API key is not configured.'));
        }

        if (empty($payload['prompt'])) {
            throw new LocalizedException(__('AI prompt is empty.'));
        }

        $requestPayload = [
            'model' => isset($payload['model']) ? (string)$payload['model'] : $this->config->getDefaultModel(),
            'prompt' => (string)$payload['prompt'],
            'context' => isset($payload['context']) && is_array($payload['context']) ? $payload['context'] : []
        ];

        $this->curl->addHeader('Content-Type', 'application/json');
        $this->curl->addHeader('Accept', 'application/json');
        $this->curl->addHeader('Authorization', 'Bearer ' . $this->config->getApiKey());
        $this->curl->setOption(CURLOPT_TIMEOUT, $this->config->getRequestTimeout());
        $this->curl->setOption(CURLOPT_CONNECTTIMEOUT, min(10, $this->config->getRequestTimeout()));

        try {
            $this->curl->post($this->config->getApiEndpoint(), $this->json->serialize($requestPayload));
        } catch (\Exception $exception) {
            throw new LocalizedException(__('AI content generation request could not be completed.'));
        }

        if ($this->curl->getStatus() < 200 || $this->curl->getStatus() >= 300) {
            throw new LocalizedException(__('AI content generation request failed.'));
        }

        return $this->decodeResponse($this->curl->getBody());
    }

    /**
     * @param string $responseBody
     * @return array
     * @throws LocalizedException
     */
    private function decodeResponse($responseBody)
    {
        $responseBody = trim((string)$responseBody);

        if ($responseBody === '') {
            throw new LocalizedException(__('AI response is empty.'));
        }

        try {
            $response = $this->json->unserialize($responseBody);
        } catch (\InvalidArgumentException $exception) {
            throw new LocalizedException(__('AI response is not valid JSON.'));
        }

        if (!is_array($response)) {
            throw new LocalizedException(__('AI response has an invalid format.'));
        }

        if (isset($response['variants']) && is_array($response['variants'])) {
            return $response;
        }

        foreach (['content', 'text', 'output'] as $key) {
            if (!isset($response[$key]) || !is_string($response[$key])) {
                continue;
            }

            try {
                $nestedResponse = $this->json->unserialize(trim($response[$key]));
            } catch (\InvalidArgumentException $exception) {
                continue;
            }

            if (is_array($nestedResponse) && isset($nestedResponse['variants']) && is_array($nestedResponse['variants'])) {
                return $nestedResponse;
            }
        }

        throw new LocalizedException(__('AI response does not contain banner variants.'));
    }
}
