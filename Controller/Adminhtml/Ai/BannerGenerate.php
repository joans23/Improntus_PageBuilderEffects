<?php

namespace Improntus\PageBuilderEffects\Controller\Adminhtml\Ai;

use Improntus\PageBuilderEffects\Api\AiBannerGeneratorInterface;
use Magento\Backend\App\Action;
use Magento\Backend\App\Action\Context;
use Magento\Framework\Controller\Result\JsonFactory;
use Magento\Framework\Exception\LocalizedException;
use Magento\Framework\Serialize\Serializer\Json;

class BannerGenerate extends Action
{
    const ADMIN_RESOURCE = 'Improntus_PageBuilderEffects::ai_generate';

    /**
     * @var JsonFactory
     */
    private $resultJsonFactory;

    /**
     * @var Json
     */
    private $json;

    /**
     * @var AiBannerGeneratorInterface
     */
    private $generator;

    public function __construct(
        Context $context,
        JsonFactory $resultJsonFactory,
        Json $json,
        AiBannerGeneratorInterface $generator
    ) {
        parent::__construct($context);
        $this->resultJsonFactory = $resultJsonFactory;
        $this->json = $json;
        $this->generator = $generator;
    }

    /**
     * @return \Magento\Framework\Controller\Result\Json
     */
    public function execute()
    {
        $result = $this->resultJsonFactory->create();

        try {
            $payload = $this->getPayload();

            return $result->setData($this->generator->generate($payload));
        } catch (LocalizedException $exception) {
            $result->setHttpResponseCode(400);

            return $result->setData(['message' => $exception->getMessage()]);
        } catch (\Exception $exception) {
            $result->setHttpResponseCode(500);

            return $result->setData(['message' => __('AI banner copy could not be generated.')]);
        }
    }

    /**
     * @return array
     */
    private function getPayload()
    {
        $content = (string)$this->getRequest()->getContent();

        if ($content !== '') {
            try {
                $data = $this->json->unserialize($content);
            } catch (\InvalidArgumentException $exception) {
                $data = [];
            }

            if (isset($data['payload']) && is_array($data['payload'])) {
                return $data['payload'];
            }

            if (is_array($data)) {
                return $data;
            }
        }

        $payload = $this->getRequest()->getParam('payload', []);

        return is_array($payload) ? $payload : [];
    }
}
