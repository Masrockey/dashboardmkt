<?php

namespace App\Models;

use Database\Factories\BtlActivityFactory;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class BtlActivity extends Model
{
    /** @use HasFactory<BtlActivityFactory> */
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'dealer_id',
        'nama_kegiatan',
        'tanggal_kegiatan',
        'lokasi',
        'kabupaten',
        'latitude',
        'longitude',
        'foto',
        'unit_display',
        'db_leads',
        'hot_prospek',
        'deal',
        'created_by_user_id',
    ];

    /**
     * The accessors to append to the model's array form.
     *
     * @var list<string>
     */
    protected $appends = [
        'foto_url',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'dealer_id' => 'integer',
            'tanggal_kegiatan' => 'date:Y-m-d',
            'latitude' => 'float',
            'longitude' => 'float',
            'db_leads' => 'integer',
            'hot_prospek' => 'integer',
            'deal' => 'integer',
        ];
    }

    /**
     * Get the public URL for the activity photo.
     */
    protected function fotoUrl(): Attribute
    {
        return Attribute::get(fn () => $this->foto ? Storage::disk('public')->url($this->foto) : null);
    }

    /**
     * Delete stored file on public disk if it exists.
     */
    public static function deleteStoredFile(?string $path): void
    {
        if ($path && Storage::disk('public')->exists($path)) {
            Storage::disk('public')->delete($path);
        }
    }

    /**
     * Get the dealer associated with this BTL activity.
     */
    public function dealer(): BelongsTo
    {
        return $this->belongsTo(Dealer::class);
    }

    /**
     * Get the user who created this BTL activity.
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by_user_id');
    }
}
