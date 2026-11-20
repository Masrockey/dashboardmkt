<?php

namespace App\Models;

use App\Enums\PameranStatus;
use Database\Factories\PameranFactory;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class Pameran extends Model
{
    /** @use HasFactory<PameranFactory> */
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'kode_pameran_md',
        'kode_pameran_ahm',
        'dealer_id',
        'jenis_pameran_id',
        'mulai_tanggal_sewa',
        'tanggal_sewa_berakhir',
        'kabupaten',
        'kecamatan',
        'detail_alamat',
        'latitude',
        'longitude',
        'status',
        'created_by_user_id',
        'spv_approved_by',
        'spv_approved_at',
        'kabag_approved_by',
        'kabag_approved_at',
        'catatan_penolakan',
        'catatan_approval',
        'file_persetujuan',
        'file_persetujuan_nama',
        'foto_kondisi',
        'catatan_kondisi',
        'kondisi_updated_at',
    ];

    /**
     * The accessors to append to the model's array form.
     *
     * @var list<string>
     */
    protected $appends = [
        'file_persetujuan_url',
        'foto_kondisi_url',
    ];

    /**
     * The "booted" method of the model.
     */
    protected static function booted(): void
    {
        static::creating(function (Pameran $pameran) {
            if (empty($pameran->status)) {
                $pameran->status = PameranStatus::MenungguSpv;
            }

            if (empty($pameran->created_by_user_id) && auth()->check()) {
                $pameran->created_by_user_id = auth()->id();
            }
        });
    }

    /**
     * Generate sequential exhibition code for Main Dealer in format: [kode pameran]-YYYYMMDD-XXXX.
     */
    public static function generateKodePameranMd(int|string|JenisPameran|null $jenisPameran = null): string
    {
        $kodePameran = 'MD';

        if ($jenisPameran instanceof JenisPameran) {
            $kodePameran = $jenisPameran->kode_pameran ?: 'MD';
        } elseif (is_numeric($jenisPameran)) {
            $found = JenisPameran::find($jenisPameran);
            if ($found && ! empty($found->kode_pameran)) {
                $kodePameran = $found->kode_pameran;
            }
        } elseif (is_string($jenisPameran) && $jenisPameran !== '') {
            $kodePameran = $jenisPameran;
        }

        $date = now()->format('Ymd');
        $prefix = "{$kodePameran}-{$date}-";

        $latest = static::where('kode_pameran_md', 'like', $prefix.'%')
            ->orderByDesc('kode_pameran_md')
            ->value('kode_pameran_md');

        if (! $latest) {
            return $prefix.'0001';
        }

        $sequence = (int) substr($latest, strlen($prefix)) + 1;

        return $prefix.str_pad((string) $sequence, 4, '0', STR_PAD_LEFT);
    }

    /**
     * Approve exhibition by SPV with optional note.
     */
    public function approveBySpv(User $user, ?string $note = null): bool
    {
        if (! in_array($this->status, [PameranStatus::MenungguSpv, PameranStatus::MenungguKabag], true)) {
            return false;
        }

        $this->spv_approved_by = $user->id;
        $this->spv_approved_at = now();
        $this->catatan_approval = $note;
        $this->status = PameranStatus::Disetujui;

        if (empty($this->kode_pameran_md)) {
            $this->kode_pameran_md = static::generateKodePameranMd($this->jenis_pameran_id);
        }

        return $this->save();
    }

    /**
     * Approve exhibition by Kabag (deprecated, delegates to SPV approval).
     */
    public function approveByKabag(User $user, ?string $note = null): bool
    {
        return $this->approveBySpv($user, $note);
    }

    /**
     * Reject exhibition with optional reason.
     */
    public function reject(User $user, ?string $reason = null): bool
    {
        $this->status = PameranStatus::Ditolak;
        $this->catatan_penolakan = $reason;

        return $this->save();
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'mulai_tanggal_sewa' => 'date:Y-m-d',
            'tanggal_sewa_berakhir' => 'date:Y-m-d',
            'latitude' => 'float',
            'longitude' => 'float',
            'status' => PameranStatus::class,
            'spv_approved_at' => 'datetime',
            'kabag_approved_at' => 'datetime',
            'kondisi_updated_at' => 'datetime',
        ];
    }

    /**
     * Get the public URL for file persetujuan.
     */
    protected function filePersetujuanUrl(): Attribute
    {
        return Attribute::get(fn () => $this->file_persetujuan ? Storage::disk('public')->url($this->file_persetujuan) : null);
    }

    /**
     * Get the public URL for foto kondisi.
     */
    protected function fotoKondisiUrl(): Attribute
    {
        return Attribute::get(fn () => $this->foto_kondisi ? Storage::disk('public')->url($this->foto_kondisi) : null);
    }

    /**
     * Delete stored file on public disk if exists.
     */
    public static function deleteStoredFile(?string $path): void
    {
        if ($path && Storage::disk('public')->exists($path)) {
            Storage::disk('public')->delete($path);
        }
    }

    /**
     * Get the dealer for this exhibition.
     */
    public function dealer(): BelongsTo
    {
        return $this->belongsTo(Dealer::class);
    }

    /**
     * Get the exhibition type.
     */
    public function jenisPameran(): BelongsTo
    {
        return $this->belongsTo(JenisPameran::class, 'jenis_pameran_id');
    }

    /**
     * Get the user who created this exhibition.
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by_user_id');
    }

    /**
     * Get the SPV who approved this exhibition.
     */
    public function spvApprover(): BelongsTo
    {
        return $this->belongsTo(User::class, 'spv_approved_by');
    }

    /**
     * Get the Kabag who approved this exhibition.
     */
    public function kabagApprover(): BelongsTo
    {
        return $this->belongsTo(User::class, 'kabag_approved_by');
    }
}
