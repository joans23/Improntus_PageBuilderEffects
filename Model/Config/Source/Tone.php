<?php

namespace Improntus\PageBuilderEffects\Model\Config\Source;

use Magento\Framework\Data\OptionSourceInterface;

class Tone implements OptionSourceInterface
{
    /**
     * @return array
     */
    public function toOptionArray()
    {
        return [
            ['value' => 'neutral', 'label' => __('Neutral')],
            ['value' => 'commercial', 'label' => __('Commercial')],
            ['value' => 'friendly', 'label' => __('Friendly')],
            ['value' => 'premium', 'label' => __('Premium')],
            ['value' => 'urgent', 'label' => __('Urgent')]
        ];
    }
}
