<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Role extends Model
{
    protected $fillable = [
        'name',
        'label',
        'description',
        'permissions',
        'is_system',
    ];

    protected $casts = [
        'permissions' => 'array',
        'is_system' => 'boolean',
    ];

    /**
     * Available system permissions categorized by module, feature, and action (Read, Write, Delete, etc.).
     *
     * @var array<string, array{group: string, feature: string, action: string, label: string, description: string}>
     */
    public const AVAILABLE_PERMISSIONS = [
        // ==================== PCD ====================
        'pcd.dashboard.read' => [
            'group' => 'PCD',
            'feature' => 'Dashboard Channel',
            'action' => 'read',
            'label' => 'Lihat Dashboard',
            'description' => 'Melihat ringkasan statistik dan grafik pameran PCD',
        ],
        'pcd.channel.read' => [
            'group' => 'PCD',
            'feature' => 'Channel (Pameran)',
            'action' => 'read',
            'label' => 'Lihat Channel',
            'description' => 'Melihat daftar dan rincian pengajuan pameran',
        ],
        'pcd.channel.write' => [
            'group' => 'PCD',
            'feature' => 'Channel (Pameran)',
            'action' => 'write',
            'label' => 'Tambah & Edit Channel',
            'description' => 'Membuat dan memperbarui data pameran',
        ],
        'pcd.channel.delete' => [
            'group' => 'PCD',
            'feature' => 'Channel (Pameran)',
            'action' => 'delete',
            'label' => 'Hapus Channel',
            'description' => 'Menghapus data pameran channel',
        ],
        'pcd.channel.export' => [
            'group' => 'PCD',
            'feature' => 'Channel (Pameran)',
            'action' => 'export',
            'label' => 'Export Channel',
            'description' => 'Mengekspor data pameran channel ke file Excel (XLSX)',
        ],
        'pcd.channel.import' => [
            'group' => 'PCD',
            'feature' => 'Channel (Pameran)',
            'action' => 'import',
            'label' => 'Import Channel',
            'description' => 'Mengimpor data pameran channel dari file Excel (XLSX)',
        ],
        'pcd.channel.approval_spv' => [
            'group' => 'PCD',
            'feature' => 'Channel (Pameran)',
            'action' => 'approval',
            'label' => 'Approval SPV',
            'description' => 'Menyetujui pameran pada tahap SPV',
        ],
        'pcd.channel.approval_kabag' => [
            'group' => 'PCD',
            'feature' => 'Channel (Pameran)',
            'action' => 'approval',
            'label' => 'Approval Kabag',
            'description' => 'Menyetujui pameran pada tahap Kabag',
        ],
        'pcd.jenis_channel.read' => [
            'group' => 'PCD',
            'feature' => 'Jenis Channel',
            'action' => 'read',
            'label' => 'Lihat Jenis Channel',
            'description' => 'Melihat daftar jenis pameran/channel',
        ],
        'pcd.jenis_channel.write' => [
            'group' => 'PCD',
            'feature' => 'Jenis Channel',
            'action' => 'write',
            'label' => 'Tambah & Edit Jenis Channel',
            'description' => 'Menambah atau memperbarui jenis channel',
        ],
        'pcd.jenis_channel.delete' => [
            'group' => 'PCD',
            'feature' => 'Jenis Channel',
            'action' => 'delete',
            'label' => 'Hapus Jenis Channel',
            'description' => 'Menghapus master data jenis channel',
        ],
        'pcd.meet_and_greet.read' => [
            'group' => 'PCD',
            'feature' => 'Meet & Greet',
            'action' => 'read',
            'label' => 'Lihat Meet & Greet',
            'description' => 'Melihat data pendaftaran Meet & Greet',
        ],
        'pcd.meet_and_greet.write' => [
            'group' => 'PCD',
            'feature' => 'Meet & Greet',
            'action' => 'write',
            'label' => 'Tambah & Edit Meet & Greet',
            'description' => 'Menambah data konsumen & mengatur form',
        ],
        'pcd.meet_and_greet.delete' => [
            'group' => 'PCD',
            'feature' => 'Meet & Greet',
            'action' => 'delete',
            'label' => 'Hapus Meet & Greet',
            'description' => 'Menghapus data pendaftar Meet & Greet',
        ],

        // ==================== PROMOSI ====================
        'promosi.atl.billboard.read' => [
            'group' => 'Promosi',
            'feature' => 'ATL - Billboard',
            'action' => 'read',
            'label' => 'Lihat Billboard',
            'description' => 'Melihat data billboard beserta evidence foto',
        ],
        'promosi.atl.billboard.write' => [
            'group' => 'Promosi',
            'feature' => 'ATL - Billboard',
            'action' => 'write',
            'label' => 'Tambah & Edit Billboard',
            'description' => 'Menambah dan memperbarui data billboard',
        ],
        'promosi.atl.billboard.delete' => [
            'group' => 'Promosi',
            'feature' => 'ATL - Billboard',
            'action' => 'delete',
            'label' => 'Hapus Billboard',
            'description' => 'Menghapus data billboard',
        ],
        'promosi.btl.read' => [
            'group' => 'Promosi',
            'feature' => 'BTL (Form Builder)',
            'action' => 'read',
            'label' => 'Lihat Form Builder',
            'description' => 'Melihat daftar form dan respon kegiatan BTL',
        ],
        'promosi.btl.write' => [
            'group' => 'Promosi',
            'feature' => 'BTL (Form Builder)',
            'action' => 'write',
            'label' => 'Tambah & Edit Form',
            'description' => 'Membuat dan memperbarui form survey/event BTL',
        ],
        'promosi.btl.delete' => [
            'group' => 'Promosi',
            'feature' => 'BTL (Form Builder)',
            'action' => 'delete',
            'label' => 'Hapus Form',
            'description' => 'Menghapus data form survey/event BTL',
        ],
        'promosi.btl.input.read' => [
            'group' => 'Promosi',
            'feature' => 'BTL - Input BTL',
            'action' => 'read',
            'label' => 'Lihat Input BTL',
            'description' => 'Melihat daftar dan detail kegiatan BTL dealer',
        ],
        'promosi.btl.input.write' => [
            'group' => 'Promosi',
            'feature' => 'BTL - Input BTL',
            'action' => 'write',
            'label' => 'Tambah & Edit Input BTL',
            'description' => 'Menginput dan memperbarui data kegiatan BTL',
        ],
        'promosi.btl.input.delete' => [
            'group' => 'Promosi',
            'feature' => 'BTL - Input BTL',
            'action' => 'delete',
            'label' => 'Hapus Input BTL',
            'description' => 'Menghapus data kegiatan BTL',
        ],

        // ==================== MARKETING ====================
        'marketing.dashboard.read' => [
            'group' => 'Marketing',
            'feature' => 'Dashboard Marketing',
            'action' => 'read',
            'label' => 'Lihat Dashboard',
            'description' => 'Melihat statistik & grafik performa marketing',
        ],
        'marketing.r2.read' => [
            'group' => 'Marketing',
            'feature' => 'Data R2 & Penjualan',
            'action' => 'read',
            'label' => 'Lihat Data R2',
            'description' => 'Melihat tabel penjualan R2',
        ],
        'marketing.r2.write' => [
            'group' => 'Marketing',
            'feature' => 'Data R2 & Penjualan',
            'action' => 'write',
            'label' => 'Tambah, Edit & Import R2',
            'description' => 'Menginput data penjualan & import spreadsheet',
        ],
        'marketing.r2.delete' => [
            'group' => 'Marketing',
            'feature' => 'Data R2 & Penjualan',
            'action' => 'delete',
            'label' => 'Hapus Data R2',
            'description' => 'Menghapus data penjualan R2',
        ],

        // ==================== MASTER DATA ====================
        'master_data.segments.read' => [
            'group' => 'Master Data',
            'feature' => 'Segment',
            'action' => 'read',
            'label' => 'Lihat Segment',
            'description' => 'Melihat master data Segment',
        ],
        'master_data.segments.write' => [
            'group' => 'Master Data',
            'feature' => 'Segment',
            'action' => 'write',
            'label' => 'Tambah & Edit Segment',
            'description' => 'Menambah atau memperbarui Segment',
        ],
        'master_data.segments.delete' => [
            'group' => 'Master Data',
            'feature' => 'Segment',
            'action' => 'delete',
            'label' => 'Hapus Segment',
            'description' => 'Menghapus data Segment',
        ],
        'master_data.brands.read' => [
            'group' => 'Master Data',
            'feature' => 'Brand',
            'action' => 'read',
            'label' => 'Lihat Brand',
            'description' => 'Melihat master data Brand',
        ],
        'master_data.brands.write' => [
            'group' => 'Master Data',
            'feature' => 'Brand',
            'action' => 'write',
            'label' => 'Tambah & Edit Brand',
            'description' => 'Menambah atau memperbarui Brand',
        ],
        'master_data.brands.delete' => [
            'group' => 'Master Data',
            'feature' => 'Brand',
            'action' => 'delete',
            'label' => 'Hapus Brand',
            'description' => 'Menghapus data Brand',
        ],
        'master_data.categories.read' => [
            'group' => 'Master Data',
            'feature' => 'Kategori',
            'action' => 'read',
            'label' => 'Lihat Kategori',
            'description' => 'Melihat master data Kategori',
        ],
        'master_data.categories.write' => [
            'group' => 'Master Data',
            'feature' => 'Kategori',
            'action' => 'write',
            'label' => 'Tambah & Edit Kategori',
            'description' => 'Menambah atau memperbarui Kategori',
        ],
        'master_data.categories.delete' => [
            'group' => 'Master Data',
            'feature' => 'Kategori',
            'action' => 'delete',
            'label' => 'Hapus Kategori',
            'description' => 'Menghapus data Kategori',
        ],
        'master_data.kabupatens.read' => [
            'group' => 'Master Data',
            'feature' => 'Kabupaten',
            'action' => 'read',
            'label' => 'Lihat Kabupaten',
            'description' => 'Melihat master data Kabupaten',
        ],
        'master_data.kabupatens.write' => [
            'group' => 'Master Data',
            'feature' => 'Kabupaten',
            'action' => 'write',
            'label' => 'Tambah & Edit Kabupaten',
            'description' => 'Menambah atau memperbarui Kabupaten',
        ],
        'master_data.kabupatens.delete' => [
            'group' => 'Master Data',
            'feature' => 'Kabupaten',
            'action' => 'delete',
            'label' => 'Hapus Kabupaten',
            'description' => 'Menghapus data Kabupaten',
        ],
        'master_data.types.read' => [
            'group' => 'Master Data',
            'feature' => 'Type Motor',
            'action' => 'read',
            'label' => 'Lihat Type',
            'description' => 'Melihat master data Type sepeda motor',
        ],
        'master_data.types.write' => [
            'group' => 'Master Data',
            'feature' => 'Type Motor',
            'action' => 'write',
            'label' => 'Tambah & Edit Type',
            'description' => 'Menambah atau memperbarui Type motor',
        ],
        'master_data.types.delete' => [
            'group' => 'Master Data',
            'feature' => 'Type Motor',
            'action' => 'delete',
            'label' => 'Hapus Type',
            'description' => 'Menghapus data Type sepeda motor',
        ],
        'master_data.series.read' => [
            'group' => 'Master Data',
            'feature' => 'Series',
            'action' => 'read',
            'label' => 'Lihat Series',
            'description' => 'Melihat master data Series kendaraan',
        ],
        'master_data.series.write' => [
            'group' => 'Master Data',
            'feature' => 'Series',
            'action' => 'write',
            'label' => 'Tambah & Edit Series',
            'description' => 'Menambah atau memperbarui Series kendaraan',
        ],
        'master_data.series.delete' => [
            'group' => 'Master Data',
            'feature' => 'Series',
            'action' => 'delete',
            'label' => 'Hapus Series',
            'description' => 'Menghapus data Series kendaraan',
        ],

        // ==================== MANAGEMENT ====================
        'management.dealers.read' => [
            'group' => 'Management',
            'feature' => 'Dealer',
            'action' => 'read',
            'label' => 'Lihat Dealer',
            'description' => 'Melihat master data Dealer',
        ],
        'management.dealers.write' => [
            'group' => 'Management',
            'feature' => 'Dealer',
            'action' => 'write',
            'label' => 'Tambah & Edit Dealer',
            'description' => 'Menambah dan mengubah Dealer',
        ],
        'management.dealers.delete' => [
            'group' => 'Management',
            'feature' => 'Dealer',
            'action' => 'delete',
            'label' => 'Hapus Dealer',
            'description' => 'Menghapus data Dealer',
        ],
        'management.users.read' => [
            'group' => 'Management',
            'feature' => 'User',
            'action' => 'read',
            'label' => 'Lihat User',
            'description' => 'Melihat daftar akun pengguna',
        ],
        'management.users.write' => [
            'group' => 'Management',
            'feature' => 'User',
            'action' => 'write',
            'label' => 'Tambah & Edit User',
            'description' => 'Menambah dan memperbarui data user & role',
        ],
        'management.users.delete' => [
            'group' => 'Management',
            'feature' => 'User',
            'action' => 'delete',
            'label' => 'Hapus User',
            'description' => 'Menghapus akun pengguna',
        ],
        'management.roles.read' => [
            'group' => 'Management',
            'feature' => 'Role & Hak Akses',
            'action' => 'read',
            'label' => 'Lihat Role',
            'description' => 'Melihat daftar role dan hak akses',
        ],
        'management.roles.write' => [
            'group' => 'Management',
            'feature' => 'Role & Hak Akses',
            'action' => 'write',
            'label' => 'Tambah & Edit Role',
            'description' => 'Membuat dan mengubah hak akses role',
        ],
        'management.roles.delete' => [
            'group' => 'Management',
            'feature' => 'Role & Hak Akses',
            'action' => 'delete',
            'label' => 'Hapus Role',
            'description' => 'Menghapus role kustom',
        ],
        'management.wa_server.read' => [
            'group' => 'Management',
            'feature' => 'WA Server',
            'action' => 'read',
            'label' => 'Lihat WA Server',
            'description' => 'Melihat status koneksi WhatsApp dan grup notifikasi aktif',
        ],
        'management.wa_server.connect' => [
            'group' => 'Management',
            'feature' => 'WA Server',
            'action' => 'connect',
            'label' => 'Koneksi WA & Tentukan Grup',
            'description' => 'Mengkoneksikan WhatsApp (QR / Pairing), kirim pesan uji coba, dan menentukan target grup notifikasi',
        ],
        'management.wa_server.write' => [
            'group' => 'Management',
            'feature' => 'WA Server',
            'action' => 'write',
            'label' => 'Pengaturan Server API',
            'description' => 'Mengatur endpoint URL server, kredensial Basic Auth, reconnect, dan melihat status server health',
        ],
    ];

    /**
     * Get structured permissions grouped by module and feature.
     *
     * @return array<string, array{group: string, features: array<int, array{feature: string, actions: array<int, array{key: string, action: string, label: string, description: string}>}>}>
     */
    public static function getGroupedPermissions(): array
    {
        $grouped = [];

        foreach (self::AVAILABLE_PERMISSIONS as $key => $perm) {
            $group = $perm['group'];
            $feature = $perm['feature'];

            if (! isset($grouped[$group])) {
                $grouped[$group] = [
                    'group' => $group,
                    'features' => [],
                ];
            }

            if (! isset($grouped[$group]['features'][$feature])) {
                $grouped[$group]['features'][$feature] = [
                    'feature' => $feature,
                    'actions' => [],
                ];
            }

            $grouped[$group]['features'][$feature]['actions'][] = [
                'key' => $key,
                'action' => $perm['action'],
                'label' => $perm['label'],
                'description' => $perm['description'],
            ];
        }

        $result = [];
        foreach ($grouped as $groupName => $groupData) {
            $result[$groupName] = [
                'group' => $groupName,
                'features' => array_values($groupData['features']),
            ];
        }

        return $result;
    }

    /**
     * Get list of all allowed permission keys, including wildcard and legacy keys.
     *
     * @return array<int, string>
     */
    public static function getAllowedPermissionKeys(): array
    {
        return array_values(array_unique(array_merge(['*'], array_keys(self::AVAILABLE_PERMISSIONS), [
            'pcd.dashboard',
            'pcd.channel',
            'pcd.channel_approval_spv',
            'pcd.channel_approval_kabag',
            'pcd.channel.approval_spv',
            'pcd.channel.approval_kabag',
            'pcd.jenis_channel',
            'pcd.meet_and_greet',
            'promosi.atl',
            'promosi.atl.read',
            'promosi.atl.write',
            'promosi.atl.delete',
            'promosi.atl.billboard',
            'promosi.btl',
            'promosi.btl.read',
            'promosi.btl.write',
            'promosi.btl.delete',
            'promosi.btl.input',
            'form_builder.create',
            'form_builder.index',
            'form_builder.read',
            'form_builder.write',
            'form_builder.delete',
            'marketing.dashboard',
            'marketing.r2',
            'master_data.access',
            'master_data.segments',
            'master_data.brands',
            'master_data.categories',
            'master_data.kabupatens',
            'master_data.types',
            'master_data.series',
            'management.dealers',
            'management.users',
            'management.roles',
            'management.wa_server',
        ])));
    }

    /**
     * Check if this role has a specific permission.
     */
    public function hasPermission(string $permission): bool
    {
        $perms = $this->permissions ?? [];

        if (in_array('*', $perms, true)) {
            return true;
        }

        if (in_array($permission, $perms, true)) {
            return true;
        }

        // Approval alias mapping (underscore vs dot)
        if (($permission === 'pcd.channel_approval_spv' || $permission === 'pcd.channel.approval_spv')
            && (in_array('pcd.channel_approval_spv', $perms, true) || in_array('pcd.channel.approval_spv', $perms, true))) {
            return true;
        }

        if (($permission === 'pcd.channel_approval_kabag' || $permission === 'pcd.channel.approval_kabag')
            && (in_array('pcd.channel_approval_kabag', $perms, true) || in_array('pcd.channel.approval_kabag', $perms, true))) {
            return true;
        }

        // Backward compatibility:
        // 1. If role has broad permission (e.g. 'pcd.channel'), grant any child action ('pcd.channel.read', 'pcd.channel.write')
        foreach ($perms as $p) {
            if ($p !== '' && str_starts_with($permission, $p.'.')) {
                // Do not grant approval, export, or import privileges from broad 'pcd.channel' permission
                if (str_starts_with($permission, 'pcd.channel.approval') || str_starts_with($permission, 'pcd.channel_approval') || $permission === 'pcd.channel.export' || $permission === 'pcd.channel.import') {
                    continue;
                }

                return true;
            }
        }

        // 2. If checking broad permission (e.g. 'pcd.channel' for sidebar/menu check), grant if role has any child action
        foreach ($perms as $p) {
            if ($p !== '' && str_starts_with($p, $permission.'.')) {
                return true;
            }
        }

        // 3. Mapping for 'master_data.access'
        // If role has 'master_data.access', grant any master_data child action
        if (in_array('master_data.access', $perms, true) && str_starts_with($permission, 'master_data.')) {
            return true;
        }
        // If checking 'master_data.access', grant if role has any master_data child action
        if ($permission === 'master_data.access') {
            foreach ($perms as $p) {
                if ($p !== '' && str_starts_with($p, 'master_data.')) {
                    return true;
                }
            }
        }

        // 4. Form Builder <-> Promosi BTL alias mapping
        if (str_starts_with($permission, 'form_builder.') || $permission === 'form_builder') {
            if (in_array('promosi.btl', $perms, true)) {
                return true;
            }
            if ($permission === 'form_builder.index' || $permission === 'form_builder.read') {
                return in_array('promosi.btl.read', $perms, true) || in_array('promosi.btl.write', $perms, true);
            }
            if ($permission === 'form_builder.create' || $permission === 'form_builder.write') {
                return in_array('promosi.btl.write', $perms, true);
            }
            if ($permission === 'form_builder.delete') {
                return in_array('promosi.btl.delete', $perms, true);
            }
            foreach ($perms as $p) {
                if (in_array($p, ['promosi.btl.read', 'promosi.btl.write', 'promosi.btl.delete'], true)) {
                    return true;
                }
            }
        }

        if ((str_starts_with($permission, 'promosi.btl.') || $permission === 'promosi.btl') && ! str_starts_with($permission, 'promosi.btl.input')) {
            if (in_array('form_builder', $perms, true)) {
                return true;
            }
            if ($permission === 'promosi.btl.read') {
                return in_array('form_builder.read', $perms, true) || in_array('form_builder.index', $perms, true);
            }
            if ($permission === 'promosi.btl.write') {
                return in_array('form_builder.write', $perms, true) || in_array('form_builder.create', $perms, true);
            }
            if ($permission === 'promosi.btl.delete') {
                return in_array('form_builder.delete', $perms, true);
            }
        }

        return false;
    }

    /**
     * Get count of users currently assigned this role.
     */
    public function getUsersCountAttribute(): int
    {
        return User::where(function ($query) {
            $query->whereJsonContains('roles', $this->name)
                ->orWhere('role', $this->name);
        })->count();
    }
}
