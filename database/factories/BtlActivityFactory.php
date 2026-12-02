<?php

namespace Database\Factories;

use App\Models\BtlActivity;
use App\Models\Dealer;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<BtlActivity>
 */
class BtlActivityFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'dealer_id' => Dealer::factory(),
            'nama_kegiatan' => fake()->randomElement([
                'GreBek Pasar Pagi',
                'Roadshow Kampung Honda',
                'Pameran Mini Kantor Desa',
                'Showroom Event Akhir Pekan',
                'Kanvasing Perumahan',
            ]),
            'tanggal_kegiatan' => fake()->dateTimeBetween('-1 month', 'now')->format('Y-m-d'),
            'lokasi' => 'Jl. '.fake()->streetName().', Mataram',
            'kabupaten' => fake()->randomElement(['KOTA MATARAM', 'KAB. LOMBOK BARAT', 'KAB. LOMBOK TENGAH', 'KAB. LOMBOK TIMUR']),
            'latitude' => fake()->latitude(-8.70, -8.50),
            'longitude' => fake()->longitude(116.05, 116.20),
            'foto' => null,
            'unit_display' => fake()->randomElement([
                'BeAT, Scoopy (2 Unit)',
                'Vario 160, PCX 160 (2 Unit)',
                'Stylus, BeAT Street, Vario 125 (3 Unit)',
            ]),
            'db_leads' => fake()->numberBetween(5, 50),
            'hot_prospek' => fake()->numberBetween(1, 15),
            'deal' => fake()->numberBetween(0, 8),
        ];
    }
}
