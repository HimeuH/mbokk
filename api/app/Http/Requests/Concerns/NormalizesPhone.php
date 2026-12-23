<?php

namespace App\Http\Requests\Concerns;

use App\Support\PhoneNumber;

/** For every request that takes a `phone`, so lookups match what is stored. */
trait NormalizesPhone
{
    protected function prepareForValidation(): void
    {
        if (is_string($this->input('phone'))) {
            $this->merge(['phone' => PhoneNumber::normalize($this->input('phone'))]);
        }
    }
}
