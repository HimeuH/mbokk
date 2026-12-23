<?php

namespace App\Support;

/**
 * One spelling per phone number, so "+221 77 123 45 67", "00221771234567" and
 * "77 123 45 67" are the same account everywhere.
 */
final class PhoneNumber
{
    public static function normalize(string $phone): string
    {
        $phone = trim($phone);
        $digits = preg_replace('/\D+/', '', $phone);

        if (str_starts_with($phone, '+')) {
            return "+{$digits}";
        }

        if (str_starts_with($digits, '00')) {
            return '+'.substr($digits, 2);
        }

        // Written without a country code, or without its "+": Senegal, where
        // national numbers have nine digits and start with 3 or 7.
        if (preg_match('/^(?:221)?([37]\d{8})$/', $digits, $matches)) {
            return "+221{$matches[1]}";
        }

        return $digits;
    }
}
