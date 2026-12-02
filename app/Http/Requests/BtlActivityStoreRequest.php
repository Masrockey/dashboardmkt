<?php

namespace App\Http\Requests;

use App\Services\PhotoExifService;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class BtlActivityStoreRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return (bool) $this->user()?->hasPermission('promosi.btl.input.write');
    }

    /**
     * Prepare the data for validation.
     */
    protected function prepareForValidation(): void
    {
        if (! $this->hasFile('foto')) {
            return;
        }

        $file = $this->file('foto');
        if (! $file || ! $file->isValid()) {
            return;
        }

        if ($this->filled('latitude') && $this->filled('longitude')) {
            return;
        }

        $gps = PhotoExifService::extractGps($file->getRealPath());
        if (! $gps) {
            return;
        }

        $merge = [
            'latitude' => $gps['latitude'],
            'longitude' => $gps['longitude'],
        ];

        if (! $this->filled('lokasi')) {
            $merge['lokasi'] = "{$gps['latitude']}, {$gps['longitude']}";
        }

        $this->merge($merge);
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $dealerRule = $this->user()?->isDealerOnly()
            ? ['nullable', 'exists:dealers,id']
            : ['required', 'exists:dealers,id'];

        return [
            'dealer_id' => $dealerRule,
            'foto' => ['required', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'nama_kegiatan' => ['required', 'string', 'max:255'],
            'tanggal_kegiatan' => ['required', 'date'],
            'lokasi' => ['required', 'string', 'max:255'],
            'kabupaten' => ['nullable', 'string', 'max:100'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'unit_display' => ['required', 'string', 'max:255'],
            'db_leads' => ['required', 'integer', 'min:0'],
            'hot_prospek' => ['required', 'integer', 'min:0'],
            'deal' => ['required', 'integer', 'min:0'],
        ];
    }

    /**
     * Get custom attributes for validator errors.
     *
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'dealer_id' => 'nama dealer',
            'foto' => 'foto kegiatan',
            'nama_kegiatan' => 'nama kegiatan',
            'tanggal_kegiatan' => 'tanggal kegiatan',
            'lokasi' => 'alamat',
            'kabupaten' => 'kabupaten / kota',
            'latitude' => 'latitude',
            'longitude' => 'longitude',
            'unit_display' => 'unit display',
            'db_leads' => 'DB / leads',
            'hot_prospek' => 'hot prospek',
            'deal' => 'deal',
        ];
    }

    /**
     * Get custom validation messages.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'dealer_id.required' => 'Nama dealer wajib dipilih.',
            'foto.required' => 'Foto kegiatan wajib diunggah.',
            'foto.image' => 'File yang diunggah harus berupa gambar.',
            'foto.mimes' => 'Format foto harus berupa JPG, JPEG, PNG, atau WEBP.',
            'foto.max' => 'Ukuran foto maksimal 5MB.',
            'nama_kegiatan.required' => 'Nama kegiatan wajib diisi.',
            'tanggal_kegiatan.required' => 'Tanggal kegiatan wajib diisi.',
            'lokasi.required' => 'Alamat kegiatan wajib diisi (otomatis dari GPS foto atau isi manual).',
            'unit_display.required' => 'Unit display wajib diisi.',
            'db_leads.required' => 'Jumlah DB / leads wajib diisi.',
            'db_leads.min' => 'Jumlah DB / leads tidak boleh negatif.',
            'hot_prospek.required' => 'Jumlah hot prospek wajib diisi.',
            'hot_prospek.min' => 'Jumlah hot prospek tidak boleh negatif.',
            'deal.required' => 'Jumlah deal wajib diisi.',
            'deal.min' => 'Jumlah deal tidak boleh negatif.',
        ];
    }
}
