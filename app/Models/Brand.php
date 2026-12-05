<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class Brand extends Model
{
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'nama_brand',
        'category_id',
        'icon_map',
    ];

    /**
     * The accessors to append to the model's array form.
     *
     * @var list<string>
     */
    protected $appends = [
        'icon_map_url',
    ];

    /**
     * Get the full URL for icon_map.
     */
    protected function iconMapUrl(): Attribute
    {
        return Attribute::make(
            get: function () {
                if (! $this->icon_map) {
                    return null;
                }

                if (str_starts_with($this->icon_map, 'http://') || str_starts_with($this->icon_map, 'https://')) {
                    return $this->icon_map;
                }

                return Storage::disk('public')->url($this->icon_map);
            },
        );
    }

    /**
     * Get the category that owns the brand.
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }
}
