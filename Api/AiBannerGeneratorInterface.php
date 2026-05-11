<?php

namespace Improntus\PageBuilderEffects\Api;

interface AiBannerGeneratorInterface
{
    /**
     * Generate structured Page Builder banner copy variants.
     *
     * @param mixed[] $payload
     * @return mixed[]
     */
    public function generate(array $payload): array;
}
