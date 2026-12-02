<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * New permissions added for the BTL Input module.
     *
     * @var list<string>
     */
    private const BTL_PERMISSIONS = [
        'promosi.btl.input.read',
        'promosi.btl.input.write',
        'promosi.btl.input.delete',
    ];

    /**
     * Roles that should receive BTL Input permissions by default.
     *
     * @var list<string>
     */
    private const TARGET_ROLES = [
        'dealer',
        'spv',
        'kabag',
        'admin',
        'spv_area',
        'spv_promosi',
    ];

    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('btl_activities', function (Blueprint $table) {
            $table->id();
            $table->foreignId('dealer_id')->constrained('dealers')->cascadeOnDelete();
            $table->string('nama_kegiatan', 255);
            $table->date('tanggal_kegiatan');
            $table->string('lokasi', 255);
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->string('foto', 255)->nullable();
            $table->string('unit_display', 255);
            $table->unsignedInteger('db_leads')->default(0);
            $table->unsignedInteger('hot_prospek')->default(0);
            $table->unsignedInteger('deal')->default(0);
            $table->foreignId('created_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        if (Schema::hasTable('roles')) {
            $roles = DB::table('roles')->whereIn('name', self::TARGET_ROLES)->get();

            foreach ($roles as $role) {
                $permissions = json_decode((string) $role->permissions, true);
                if (! is_array($permissions)) {
                    $permissions = [];
                }

                if (in_array('*', $permissions, true)) {
                    continue;
                }

                $updated = array_values(array_unique(array_merge($permissions, self::BTL_PERMISSIONS)));

                DB::table('roles')
                    ->where('id', $role->id)
                    ->update([
                        'permissions' => json_encode($updated),
                        'updated_at' => now(),
                    ]);
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('btl_activities');

        if (Schema::hasTable('roles')) {
            $roles = DB::table('roles')->whereIn('name', self::TARGET_ROLES)->get();

            foreach ($roles as $role) {
                $permissions = json_decode((string) $role->permissions, true);
                if (! is_array($permissions) || in_array('*', $permissions, true)) {
                    continue;
                }

                $filtered = array_values(array_diff($permissions, self::BTL_PERMISSIONS));

                DB::table('roles')
                    ->where('id', $role->id)
                    ->update([
                        'permissions' => json_encode($filtered),
                        'updated_at' => now(),
                    ]);
            }
        }
    }
};
