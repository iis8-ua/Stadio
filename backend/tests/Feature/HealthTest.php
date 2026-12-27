<?php

namespace Tests\Feature;

use Tests\TestCase;

class HealthTest extends TestCase
{
    public function test_health_endpoint_is_available_outside_api(): void
    {
        $response = $this->get('/up');

        $response->assertOk();
    }
}
