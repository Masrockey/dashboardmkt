<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('billboards', function (Blueprint $table) {
            $table->string('kabupaten', 100)->nullable()->after('lokasi');
        });

        // Backfill existing billboards based on location / coordinates
        $kabupatenMappings = [
            2 => 'KAB. LOMBOK TIMUR',
            3 => 'KAB. LOMBOK TIMUR',
            4 => 'KAB. LOMBOK TENGAH',
            5 => 'KAB. LOMBOK BARAT',
            6 => 'KOTA MATARAM',
            7 => 'KAB. LOMBOK TENGAH',
            8 => 'KAB. LOMBOK TENGAH',
            9 => 'KOTA MATARAM',
            10 => 'KAB. SUMBAWA BARAT',
            11 => 'KAB. SUMBAWA',
            12 => 'KOTA BIMA',
        ];

        foreach ($kabupatenMappings as $id => $kabupaten) {
            DB::table('billboards')->where('id', $id)->whereNull('kabupaten')->update(['kabupaten' => $kabupaten]);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('billboards', function (Blueprint $table) {
            $table->dropColumn('kabupaten');
        });
    }
};
