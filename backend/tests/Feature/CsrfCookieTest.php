<?php

namespace Tests\Feature;

use Tests\TestCase;

class CsrfCookieTest extends TestCase
{
    public function test_csrf_cookie_endpoint_initializes_xsrf_cookie(): void
    {
        $response = $this->get('/sanctum/csrf-cookie');

        $response->assertNoContent();
        $response->assertCookie('XSRF-TOKEN');
    }
}
