import type { Dealer } from './dealer';

export interface BtlActivityItem {
    id: number;
    dealer_id: number;
    dealer?: Pick<Dealer, 'id' | 'kode_dealer' | 'nama_dealer'> | null;
    nama_kegiatan: string;
    tanggal_kegiatan: string;
    lokasi: string;
    kabupaten?: string | null;
    latitude: number | null;
    longitude: number | null;
    foto: string | null;
    foto_url?: string | null;
    unit_display: string;
    db_leads: number;
    hot_prospek: number;
    deal: number;
    created_by_user_id?: number | null;
    creator?: { id: number; name: string } | null;
    created_at: string;
    updated_at: string;
}

export interface PaginatedBtlActivities {
    data: BtlActivityItem[];
    current_page: number;
    first_page_url: string;
    from: number | null;
    last_page: number;
    last_page_url: string;
    links: Array<{
        url: string | null;
        label: string;
        active: boolean;
    }>;
    next_page_url: string | null;
    path: string;
    per_page: number;
    prev_page_url: string | null;
    to: number | null;
    total: number;
}
