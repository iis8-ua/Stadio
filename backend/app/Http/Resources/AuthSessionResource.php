<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AuthSessionResource extends JsonResource
{
    public function __construct($resource, private readonly ?string $token = null)
    {
        parent::__construct($resource);
    }

    public function toArray(Request $request): array
    {
        return [
            'user' => (new UserResource($this->resource))->resolve($request),
            'activeProfile' => $this->active_profile,
            'token' => $this->token,
        ];
    }
}
