<?php

namespace App\Policies;

use App\Enums\PameranStatus;
use App\Enums\UserRole;
use App\Models\Pameran;
use App\Models\User;

class PameranPolicy
{
    /**
     * Determine whether the user can view any models.
     */
    public function viewAny(User $user): bool
    {
        return true;
    }

    /**
     * Determine whether the user can view the model.
     */
    public function view(User $user, Pameran $pameran): bool
    {
        if ($user->isDealerOnly()) {
            return $user->dealer_id !== null && $pameran->dealer_id === $user->dealer_id;
        }

        return true;
    }

    /**
     * Determine whether the user can create models.
     */
    public function create(User $user): bool
    {
        if ($user->isDealerOnly()) {
            return $user->dealer_id !== null;
        }

        return true;
    }

    /**
     * Determine whether the user can update the model.
     */
    public function update(User $user, Pameran $pameran): bool
    {
        if ($user->isDealerOnly()) {
            if ($user->dealer_id === null || $pameran->dealer_id !== $user->dealer_id) {
                return false;
            }

            // Role dealer tidak bisa melakukan edit pada list channel yang sudah disetujui oleh SPV
            if ($pameran->status === PameranStatus::Disetujui || $pameran->spv_approved_at !== null) {
                return false;
            }

            return true;
        }

        return true;
    }

    /**
     * Determine whether the user can export channels.
     */
    public function export(User $user): bool
    {
        return $user->hasPermission('pcd.channel.export')
            || $user->hasRole(UserRole::Superadmin);
    }

    /**
     * Determine whether the user can import channels.
     */
    public function import(User $user): bool
    {
        return $user->hasPermission('pcd.channel.import')
            || $user->hasRole(UserRole::Superadmin);
    }

    /**
     * Determine whether the user can delete the model.
     */
    public function delete(User $user, Pameran $pameran): bool
    {
        if ($user->isDealerOnly()) {
            if ($user->dealer_id === null || $pameran->dealer_id !== $user->dealer_id) {
                return false;
            }

            // Role dealer tidak bisa menghapus channel yang sudah disetujui oleh SPV
            if ($pameran->status === PameranStatus::Disetujui || $pameran->spv_approved_at !== null) {
                return false;
            }

            return true;
        }

        return true;
    }

    /**
     * Determine whether the user can approve at the SPV stage.
     */
    public function approveSpv(User $user, Pameran $pameran): bool
    {
        return $user->hasPermission('pcd.channel.approval_spv')
            || $user->hasPermission('pcd.channel_approval_spv')
            || $user->hasAnyRole([UserRole::Spv, UserRole::Superadmin]);
    }

    /**
     * Determine whether the user can approve at the Kabag stage.
     * (Deprecated: Kabag approval is removed).
     */
    public function approveKabag(User $user, Pameran $pameran): bool
    {
        return false;
    }

    /**
     * Determine whether the user can reject the model.
     */
    public function reject(User $user, Pameran $pameran): bool
    {
        if ($user->hasRole(UserRole::Superadmin)) {
            return true;
        }

        $canApprove = $user->hasPermission('pcd.channel.approval_spv')
            || $user->hasPermission('pcd.channel_approval_spv')
            || $user->hasRole(UserRole::Spv);

        if ($canApprove && in_array($pameran->status, [PameranStatus::MenungguSpv, PameranStatus::MenungguKabag], true)) {
            return true;
        }

        return false;
    }

    /**
     * Determine whether the user can upload approval file for the channel.
     */
    public function uploadPersetujuan(User $user, Pameran $pameran): bool
    {
        if ($pameran->status !== PameranStatus::Disetujui) {
            return false;
        }

        if ($user->isDealerOnly()) {
            return $user->dealer_id !== null && $pameran->dealer_id === $user->dealer_id;
        }

        return true;
    }

    /**
     * Determine whether the user can update condition photo for the channel.
     */
    public function updateKondisi(User $user, Pameran $pameran): bool
    {
        if ($pameran->status !== PameranStatus::Disetujui) {
            return false;
        }

        if ($user->isDealerOnly()) {
            return $user->dealer_id !== null && $pameran->dealer_id === $user->dealer_id;
        }

        return true;
    }
}
