<?php

namespace Improntus\PageBuilderEffects\Helper;

use Magento\Framework\App\Helper\AbstractHelper;
use Magento\Framework\App\Helper\Context;
use Magento\Framework\Encryption\EncryptorInterface;
use Magento\Store\Model\ScopeInterface;

class Config extends AbstractHelper
{
    const XML_PATH_ENABLE_AI = 'pagebuilder_effects/ai/enable_ai';
    const XML_PATH_API_ENDPOINT = 'pagebuilder_effects/ai/api_endpoint';
    const XML_PATH_API_KEY = 'pagebuilder_effects/ai/api_key';
    const XML_PATH_DEFAULT_MODEL = 'pagebuilder_effects/ai/default_model';
    const XML_PATH_DEFAULT_TONE = 'pagebuilder_effects/ai/default_tone';
    const XML_PATH_DEFAULT_LANGUAGE = 'pagebuilder_effects/ai/default_language';
    const XML_PATH_REQUEST_TIMEOUT = 'pagebuilder_effects/ai/request_timeout';

    /**
     * @var EncryptorInterface
     */
    private $encryptor;

    public function __construct(
        Context $context,
        EncryptorInterface $encryptor
    ) {
        parent::__construct($context);
        $this->encryptor = $encryptor;
    }

    /**
     * @param int|string|null $storeId
     * @return bool
     */
    public function isAiEnabled($storeId = null)
    {
        return $this->scopeConfig->isSetFlag(
            self::XML_PATH_ENABLE_AI,
            ScopeInterface::SCOPE_STORE,
            $storeId
        );
    }

    /**
     * @param int|string|null $storeId
     * @return string
     */
    public function getApiEndpoint($storeId = null)
    {
        return trim((string)$this->scopeConfig->getValue(
            self::XML_PATH_API_ENDPOINT,
            ScopeInterface::SCOPE_STORE,
            $storeId
        ));
    }

    /**
     * @param int|string|null $storeId
     * @return string
     */
    public function getApiKey($storeId = null)
    {
        $value = (string)$this->scopeConfig->getValue(
            self::XML_PATH_API_KEY,
            ScopeInterface::SCOPE_STORE,
            $storeId
        );

        if ($value === '') {
            return '';
        }

        return (string)$this->encryptor->decrypt($value);
    }

    /**
     * @param int|string|null $storeId
     * @return string
     */
    public function getDefaultModel($storeId = null)
    {
        return trim((string)$this->scopeConfig->getValue(
            self::XML_PATH_DEFAULT_MODEL,
            ScopeInterface::SCOPE_STORE,
            $storeId
        ));
    }

    /**
     * @param int|string|null $storeId
     * @return string
     */
    public function getDefaultTone($storeId = null)
    {
        $tone = (string)$this->scopeConfig->getValue(
            self::XML_PATH_DEFAULT_TONE,
            ScopeInterface::SCOPE_STORE,
            $storeId
        );

        return $tone ?: 'neutral';
    }

    /**
     * @param int|string|null $storeId
     * @return string
     */
    public function getDefaultLanguage($storeId = null)
    {
        $language = trim((string)$this->scopeConfig->getValue(
            self::XML_PATH_DEFAULT_LANGUAGE,
            ScopeInterface::SCOPE_STORE,
            $storeId
        ));

        return $language ?: 'es';
    }

    /**
     * @param int|string|null $storeId
     * @return int
     */
    public function getRequestTimeout($storeId = null)
    {
        $timeout = (int)$this->scopeConfig->getValue(
            self::XML_PATH_REQUEST_TIMEOUT,
            ScopeInterface::SCOPE_STORE,
            $storeId
        );

        if ($timeout <= 0) {
            return 30;
        }

        return min($timeout, 120);
    }

    /**
     * @param int|string|null $storeId
     * @return bool
     */
    public function canUseAi($storeId = null)
    {
        return $this->isAiEnabled($storeId) &&
            $this->getApiEndpoint($storeId) !== '' &&
            $this->getApiKey($storeId) !== '';
    }
}
