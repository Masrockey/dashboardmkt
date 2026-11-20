<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('pamerans', function (Blueprint $table) {
            $table->string('file_persetujuan', 255)->nullable()->after('catatan_approval');
            $table->string('file_persetujuan_nama', 255)->nullable()->after('file_persetujuan');
            $table->string('foto_kondisi', 255)->nullable()->after('file_persetujuan_nama');
            $table->text('catatan_kondisi')->nullable()->after('foto_kondisi');
            $table->timestamp('kondisi_updated_at')->nullable()->after('catatan_kondisi');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('pamerans', function (Blueprint $table) {
            $table->dropColumn([
                'file_persetujuan',
                'file_persetujuan_nama',
                'foto_kondisi',
                'catatan_kondisi',
                'kondisi_updated_at',
            ]);
        });
    }
};
