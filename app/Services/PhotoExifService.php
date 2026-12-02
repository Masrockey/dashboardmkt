<?php

namespace App\Services;

class PhotoExifService
{
    /**
     * Extract decimal GPS coordinates from an image file's EXIF metadata.
     *
     * @return array{latitude: float, longitude: float}|null
     */
    public static function extractGps(string $filePath): ?array
    {
        if (! function_exists('exif_read_data') || ! is_file($filePath)) {
            return null;
        }

        $exif = @exif_read_data($filePath, 'GPS', true);
        if (! is_array($exif)) {
            return null;
        }

        $gps = $exif['GPS'] ?? $exif;
        if (! is_array($gps)) {
            return null;
        }

        $latCoords = $gps['GPSLatitude'] ?? null;
        $lonCoords = $gps['GPSLongitude'] ?? null;
        if (! is_array($latCoords) || ! is_array($lonCoords)) {
            return null;
        }

        $latRef = strtoupper((string) ($gps['GPSLatitudeRef'] ?? 'N'));
        $lonRef = strtoupper((string) ($gps['GPSLongitudeRef'] ?? 'E'));

        $latitude = self::convertDmsToDecimal($latCoords, $latRef);
        $longitude = self::convertDmsToDecimal($lonCoords, $lonRef);

        if ($latitude === null || $longitude === null) {
            return null;
        }

        if ($latitude < -90 || $latitude > 90 || $longitude < -180 || $longitude > 180) {
            return null;
        }

        return [
            'latitude' => round($latitude, 6),
            'longitude' => round($longitude, 6),
        ];
    }

    /**
     * Convert EXIF DMS (degrees, minutes, seconds) array to signed decimal degrees.
     *
     * @param  array<int, mixed>  $dms
     */
    private static function convertDmsToDecimal(array $dms, string $ref): ?float
    {
        if (count($dms) < 3) {
            return null;
        }

        $degrees = self::parseRational($dms[0] ?? null);
        $minutes = self::parseRational($dms[1] ?? null);
        $seconds = self::parseRational($dms[2] ?? null);

        if ($degrees === null || $minutes === null || $seconds === null) {
            return null;
        }

        $decimal = $degrees + ($minutes / 60) + ($seconds / 3600);

        if (str_starts_with($ref, 'S') || str_starts_with($ref, 'W')) {
            $decimal *= -1;
        }

        return $decimal;
    }

    /**
     * Parse an EXIF rational string (e.g. "8/1") or numeric value into float.
     */
    private static function parseRational(mixed $value): ?float
    {
        if (is_int($value) || is_float($value)) {
            return (float) $value;
        }

        if (! is_string($value) || trim($value) === '') {
            return null;
        }

        $parts = explode('/', $value);
        if (count($parts) === 2) {
            $numerator = (float) $parts[0];
            $denominator = (float) $parts[1];

            if ($denominator == 0.0) {
                return null;
            }

            return $numerator / $denominator;
        }

        return is_numeric($value) ? (float) $value : null;
    }
}
