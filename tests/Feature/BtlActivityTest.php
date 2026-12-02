<?php

use App\Models\BtlActivity;
use App\Models\Dealer;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

/**
 * Create a minimal valid JPEG UploadedFile containing real EXIF GPS metadata
 * representing -8.583333, 116.116667 (8°35'0"S, 116°7'0"E).
 */
function createJpegWithGpsExif(string $filename = 'gps_photo.jpg'): UploadedFile
{
    $image = imagecreatetruecolor(20, 20);
    ob_start();
    imagejpeg($image, null, 85);
    $jpegBytes = (string) ob_get_clean();
    imagedestroy($image);

    $latData = pack('VVVVVV', 8, 1, 35, 1, 0, 1);
    $lonData = pack('VVVVVV', 116, 1, 7, 1, 0, 1);

    $gpsIfdOffset = 26;
    $dataOffset = $gpsIfdOffset + 2 + (4 * 12) + 4; // 80
    $lonDataOffset = $dataOffset + strlen($latData); // 104

    $tiff = 'II'.pack('vV', 42, 8);
    // IFD0: 1 entry -> GPS IFD pointer (0x8825)
    $tiff .= pack('v', 1);
    $tiff .= pack('vvVV', 0x8825, 4, 1, $gpsIfdOffset);
    $tiff .= pack('V', 0);

    // GPS IFD: 4 entries
    $tiff .= pack('v', 4);
    $tiff .= pack('vvV', 0x0001, 2, 2)."S\x00\x00\x00";
    $tiff .= pack('vvVV', 0x0002, 5, 3, $dataOffset);
    $tiff .= pack('vvV', 0x0003, 2, 2)."E\x00\x00\x00";
    $tiff .= pack('vvVV', 0x0004, 5, 3, $lonDataOffset);
    $tiff .= pack('V', 0);
    $tiff .= $latData.$lonData;

    $exifPayload = "Exif\x00\x00".$tiff;
    $app1 = "\xFF\xE1".pack('n', strlen($exifPayload) + 2).$exifPayload;

    $jpegWithExif = substr($jpegBytes, 0, 2).$app1.substr($jpegBytes, 2);

    $tmpPath = tempnam(sys_get_temp_dir(), 'btl_gps_');
    file_put_contents($tmpPath, $jpegWithExif);

    return new UploadedFile($tmpPath, $filename, 'image/jpeg', null, true);
}

test('guests are redirected to the login page when visiting btl', function () {
    $response = $this->get(route('btl.index'));

    $response->assertRedirect(route('login'));
});

test('unauthorized users without promosi.btl.input.read permission cannot access btl index', function () {
    Role::create([
        'name' => 'no_btl_role',
        'label' => 'No BTL Role',
        'permissions' => ['pcd.dashboard.read'],
        'is_system' => false,
    ]);

    $user = User::factory()->create([
        'roles' => ['no_btl_role'],
        'role' => 'no_btl_role',
    ]);

    $response = $this->actingAs($user)->get(route('btl.index'));

    $response->assertForbidden();
});

test('superadmin can view btl index page with activities, dealers, and stats', function () {
    $superadmin = User::factory()->create([
        'roles' => ['superadmin'],
        'role' => 'superadmin',
    ]);

    $dealer = Dealer::factory()->create();
    BtlActivity::factory()->create([
        'dealer_id' => $dealer->id,
        'nama_kegiatan' => 'Grebek Pasar Cakranegara',
        'db_leads' => 25,
        'hot_prospek' => 10,
        'deal' => 4,
    ]);

    $response = $this->actingAs($superadmin)->get(route('btl.index'));

    $response->assertOk();
    $response->assertInertia(fn ($page) => $page
        ->component('btl/index')
        ->has('activities.data', 1)
        ->has('dealers')
        ->has('kabupatenList')
        ->where('isDealer', false)
        ->where('stats.total_kegiatan', 1)
        ->where('stats.total_leads', 25)
        ->where('stats.total_hot_prospek', 10)
        ->where('stats.total_deal', 4)
    );
});

test('dealer only sees their own btl activities and scoped stats', function () {
    $dealerA = Dealer::factory()->create();
    $dealerB = Dealer::factory()->create();

    $dealerUser = User::factory()->create([
        'roles' => ['dealer'],
        'role' => 'dealer',
        'dealer_id' => $dealerA->id,
    ]);

    BtlActivity::factory()->create([
        'dealer_id' => $dealerA->id,
        'nama_kegiatan' => 'Kegiatan Dealer A',
        'db_leads' => 12,
        'hot_prospek' => 5,
        'deal' => 2,
    ]);

    BtlActivity::factory()->create([
        'dealer_id' => $dealerB->id,
        'nama_kegiatan' => 'Kegiatan Dealer B',
        'db_leads' => 99,
        'hot_prospek' => 50,
        'deal' => 20,
    ]);

    $response = $this->actingAs($dealerUser)->get(route('btl.index'));

    $response->assertOk();
    $response->assertInertia(fn ($page) => $page
        ->component('btl/index')
        ->has('activities.data', 1)
        ->where('activities.data.0.nama_kegiatan', 'Kegiatan Dealer A')
        ->where('isDealer', true)
        ->where('dealerId', $dealerA->id)
        ->where('stats.total_kegiatan', 1)
        ->where('stats.total_leads', 12)
        ->where('stats.total_hot_prospek', 5)
        ->where('stats.total_deal', 2)
    );
});

test('dealer creating btl activity automatically assigns their own dealer_id even if another is submitted', function () {
    Storage::fake('public');

    $dealerA = Dealer::factory()->create();
    $dealerB = Dealer::factory()->create();

    $dealerUser = User::factory()->create([
        'roles' => ['dealer'],
        'role' => 'dealer',
        'dealer_id' => $dealerA->id,
    ]);

    $response = $this->actingAs($dealerUser)->post(route('btl.store'), [
        'dealer_id' => $dealerB->id, // attempt spoof
        'foto' => UploadedFile::fake()->image('event.jpg'),
        'nama_kegiatan' => 'Roadshow Kampung Honda',
        'tanggal_kegiatan' => '2026-12-01',
        'lokasi' => 'Lapangan Umum Mataram',
        'unit_display' => 'BeAT, Scoopy (2 Unit)',
        'db_leads' => 18,
        'hot_prospek' => 6,
        'deal' => 3,
    ]);

    $response->assertRedirect(route('btl.index'));

    $activity = BtlActivity::where('nama_kegiatan', 'Roadshow Kampung Honda')->first();
    expect($activity)->not->toBeNull();
    expect($activity->dealer_id)->toBe($dealerA->id);
    expect($activity->created_by_user_id)->toBe($dealerUser->id);
    Storage::disk('public')->assertExists($activity->foto);
});

test('dealer cannot update or delete another dealers btl activity', function () {
    $dealerA = Dealer::factory()->create();
    $dealerB = Dealer::factory()->create();

    $dealerUser = User::factory()->create([
        'roles' => ['dealer'],
        'role' => 'dealer',
        'dealer_id' => $dealerA->id,
    ]);

    $otherActivity = BtlActivity::factory()->create([
        'dealer_id' => $dealerB->id,
    ]);

    $updateResponse = $this->actingAs($dealerUser)->put(route('btl.update', $otherActivity), [
        'dealer_id' => $dealerB->id,
        'nama_kegiatan' => 'Attempt Edit',
        'tanggal_kegiatan' => '2026-12-01',
        'lokasi' => 'Mataram',
        'unit_display' => 'BeAT',
        'db_leads' => 1,
        'hot_prospek' => 0,
        'deal' => 0,
    ]);
    $updateResponse->assertForbidden();

    $deleteResponse = $this->actingAs($dealerUser)->delete(route('btl.destroy', $otherActivity));
    $deleteResponse->assertForbidden();
    expect(BtlActivity::find($otherActivity->id))->not->toBeNull();
});

test('authorized user can create, update, and delete btl activity with photo cleanup', function () {
    Storage::fake('public');

    $superadmin = User::factory()->create([
        'roles' => ['superadmin'],
        'role' => 'superadmin',
    ]);
    $dealer = Dealer::factory()->create();

    $initialFoto = UploadedFile::fake()->image('initial.jpg');

    $this->actingAs($superadmin)->post(route('btl.store'), [
        'dealer_id' => $dealer->id,
        'foto' => $initialFoto,
        'nama_kegiatan' => 'Pameran Mini Awal',
        'tanggal_kegiatan' => '2026-12-01',
        'lokasi' => 'Jl. Pejanggik, Mataram',
        'kabupaten' => 'KOTA MATARAM',
        'latitude' => -8.583333,
        'longitude' => 116.116667,
        'unit_display' => 'Vario 160 (2 Unit)',
        'db_leads' => 20,
        'hot_prospek' => 7,
        'deal' => 2,
    ])->assertRedirect(route('btl.index'));

    $activity = BtlActivity::first();
    expect($activity->kabupaten)->toBe('KOTA MATARAM');
    $oldPhotoPath = $activity->foto;
    Storage::disk('public')->assertExists($oldPhotoPath);

    // Update without uploading a new photo preserves existing photo
    $this->actingAs($superadmin)->put(route('btl.update', $activity), [
        'dealer_id' => $dealer->id,
        'nama_kegiatan' => 'Pameran Mini Revisi',
        'tanggal_kegiatan' => '2026-12-02',
        'lokasi' => 'Jl. Selaparang, Mataram',
        'kabupaten' => 'KAB. LOMBOK BARAT',
        'unit_display' => 'PCX 160 (2 Unit)',
        'db_leads' => 24,
        'hot_prospek' => 9,
        'deal' => 4,
    ])->assertRedirect(route('btl.index'));

    $activity->refresh();
    expect($activity->nama_kegiatan)->toBe('Pameran Mini Revisi');
    expect($activity->kabupaten)->toBe('KAB. LOMBOK BARAT');
    expect($activity->foto)->toBe($oldPhotoPath);

    // Update with new photo replaces and deletes old photo
    $newFoto = UploadedFile::fake()->image('updated.jpg');
    $this->actingAs($superadmin)->put(route('btl.update', $activity), [
        'dealer_id' => $dealer->id,
        'foto' => $newFoto,
        'nama_kegiatan' => 'Pameran Mini Final',
        'tanggal_kegiatan' => '2026-12-02',
        'lokasi' => 'Jl. Selaparang, Mataram',
        'unit_display' => 'PCX 160 (2 Unit)',
        'db_leads' => 30,
        'hot_prospek' => 12,
        'deal' => 5,
    ])->assertRedirect(route('btl.index'));

    $activity->refresh();
    $newPhotoPath = $activity->foto;
    expect($newPhotoPath)->not->toBe($oldPhotoPath);
    Storage::disk('public')->assertMissing($oldPhotoPath);
    Storage::disk('public')->assertExists($newPhotoPath);

    // Delete removes record and photo
    $this->actingAs($superadmin)->delete(route('btl.destroy', $activity))
        ->assertRedirect(route('btl.index'));

    expect(BtlActivity::find($activity->id))->toBeNull();
    Storage::disk('public')->assertMissing($newPhotoPath);
});

test('btl validation rejects missing required fields and negative numbers', function () {
    $superadmin = User::factory()->create([
        'roles' => ['superadmin'],
        'role' => 'superadmin',
    ]);

    $response = $this->actingAs($superadmin)->post(route('btl.store'), [
        'dealer_id' => '',
        'nama_kegiatan' => '',
        'tanggal_kegiatan' => '',
        'lokasi' => '',
        'unit_display' => '',
        'db_leads' => -5,
        'hot_prospek' => -1,
        'deal' => -2,
    ]);

    $response->assertSessionHasErrors([
        'dealer_id',
        'foto',
        'nama_kegiatan',
        'tanggal_kegiatan',
        'lokasi',
        'unit_display',
        'db_leads',
        'hot_prospek',
        'deal',
    ]);
});

test('extract-exif endpoint and btl store automatically extract gps coordinates from photo exif', function () {
    Storage::fake('public');

    $dealer = Dealer::factory()->create();
    $dealerUser = User::factory()->create([
        'roles' => ['dealer'],
        'role' => 'dealer',
        'dealer_id' => $dealer->id,
    ]);

    $gpsFoto = createJpegWithGpsExif();

    $exifResponse = $this->actingAs($dealerUser)->postJson(route('btl.extract-exif'), [
        'foto' => $gpsFoto,
    ]);

    $exifResponse->assertOk()
        ->assertJson([
            'has_gps' => true,
            'latitude' => -8.583333,
            'longitude' => 116.116667,
        ]);

    // Also test store auto-populating latitude, longitude, and lokasi from uploaded photo EXIF
    $gpsFotoForStore = createJpegWithGpsExif('store_gps.jpg');

    $storeResponse = $this->actingAs($dealerUser)->post(route('btl.store'), [
        'foto' => $gpsFotoForStore,
        'nama_kegiatan' => 'Kanvasing GPS',
        'tanggal_kegiatan' => '2026-12-02',
        'lokasi' => '', // left empty intentionally to verify EXIF auto-fill
        'unit_display' => 'Scoopy (1 Unit)',
        'db_leads' => 10,
        'hot_prospek' => 3,
        'deal' => 1,
    ]);

    $storeResponse->assertRedirect(route('btl.index'));

    $activity = BtlActivity::where('nama_kegiatan', 'Kanvasing GPS')->first();
    expect($activity)->not->toBeNull();
    expect($activity->latitude)->toBe(-8.583333);
    expect($activity->longitude)->toBe(116.116667);
    expect($activity->lokasi)->toBe('-8.583333, 116.116667');
});

test('promosi.btl.input permission is isolated from form_builder and promosi.btl form permissions', function () {
    $btlOnlyRole = Role::create([
        'name' => 'btl_input_only',
        'label' => 'BTL Input Only',
        'permissions' => ['promosi.btl.input.read', 'promosi.btl.input.write'],
        'is_system' => false,
    ]);

    expect($btlOnlyRole->hasPermission('promosi.btl.input.read'))->toBeTrue();
    expect($btlOnlyRole->hasPermission('promosi.btl.input'))->toBeTrue();
    expect($btlOnlyRole->hasPermission('form_builder.read'))->toBeFalse();
    expect($btlOnlyRole->hasPermission('promosi.btl.read'))->toBeFalse();

    $formOnlyRole = Role::create([
        'name' => 'form_only',
        'label' => 'Form Builder Only',
        'permissions' => ['promosi.btl.read', 'promosi.btl.write'],
        'is_system' => false,
    ]);

    expect($formOnlyRole->hasPermission('form_builder.read'))->toBeTrue();
    expect($formOnlyRole->hasPermission('promosi.btl.input.read'))->toBeFalse();
    expect($formOnlyRole->hasPermission('promosi.btl.input'))->toBeFalse();
});

test('btl index filters activities by kabupaten', function () {
    $superadmin = User::factory()->create([
        'roles' => ['superadmin'],
        'role' => 'superadmin',
    ]);

    BtlActivity::factory()->create([
        'nama_kegiatan' => 'Event Mataram',
        'kabupaten' => 'KOTA MATARAM',
    ]);
    BtlActivity::factory()->create([
        'nama_kegiatan' => 'Event Sumbawa',
        'kabupaten' => 'KAB. SUMBAWA',
    ]);

    $response = $this->actingAs($superadmin)->get(route('btl.index', ['kabupaten' => 'KOTA MATARAM']));

    $response->assertOk();
    $response->assertInertia(fn ($page) => $page
        ->component('btl/index')
        ->has('activities.data', 1)
        ->where('activities.data.0.nama_kegiatan', 'Event Mataram')
    );
});

test('guests are redirected to login when visiting btl dashboard', function () {
    $response = $this->get(route('btl.dashboard'));

    $response->assertRedirect(route('login'));
});

test('unauthorized users cannot access btl dashboard', function () {
    Role::create([
        'name' => 'no_btl_dashboard_role',
        'label' => 'No BTL Dashboard Role',
        'permissions' => ['pcd.dashboard.read'],
        'is_system' => false,
    ]);

    $user = User::factory()->create([
        'roles' => ['no_btl_dashboard_role'],
        'role' => 'no_btl_dashboard_role',
    ]);

    $response = $this->actingAs($user)->get(route('btl.dashboard'));

    $response->assertForbidden();
});

test('superadmin can view btl dashboard with map activities, recent activities, and stats', function () {
    $superadmin = User::factory()->create([
        'roles' => ['superadmin'],
        'role' => 'superadmin',
    ]);

    $withCoords = BtlActivity::factory()->create([
        'nama_kegiatan' => 'Event Dengan Koordinat',
        'latitude' => -8.583333,
        'longitude' => 116.116667,
        'db_leads' => 20,
        'hot_prospek' => 8,
        'deal' => 3,
    ]);

    BtlActivity::factory()->create([
        'nama_kegiatan' => 'Event Tanpa Koordinat',
        'latitude' => null,
        'longitude' => null,
        'db_leads' => 10,
        'hot_prospek' => 2,
        'deal' => 1,
    ]);

    $response = $this->actingAs($superadmin)->get(route('btl.dashboard'));

    $response->assertOk();
    $response->assertInertia(fn ($page) => $page
        ->component('btl/dashboard')
        ->has('mapActivities', 1)
        ->where('mapActivities.0.id', $withCoords->id)
        ->has('recentActivities', 2)
        ->where('stats.total_kegiatan', 2)
        ->where('stats.total_titik_peta', 1)
        ->where('stats.total_leads', 30)
        ->where('stats.total_hot_prospek', 10)
        ->where('stats.total_deal', 4)
        ->where('isDealer', false)
    );
});

test('dealer only sees their own btl activities on btl dashboard', function () {
    $dealerA = Dealer::factory()->create();
    $dealerB = Dealer::factory()->create();

    $dealerUser = User::factory()->create([
        'roles' => ['dealer'],
        'role' => 'dealer',
        'dealer_id' => $dealerA->id,
    ]);

    BtlActivity::factory()->create([
        'dealer_id' => $dealerA->id,
        'nama_kegiatan' => 'BTL Dealer A',
        'latitude' => -8.583333,
        'longitude' => 116.116667,
        'db_leads' => 15,
        'hot_prospek' => 5,
        'deal' => 2,
    ]);

    BtlActivity::factory()->create([
        'dealer_id' => $dealerB->id,
        'nama_kegiatan' => 'BTL Dealer B',
        'latitude' => -8.600000,
        'longitude' => 116.150000,
        'db_leads' => 40,
        'hot_prospek' => 20,
        'deal' => 10,
    ]);

    $response = $this->actingAs($dealerUser)->get(route('btl.dashboard'));

    $response->assertOk();
    $response->assertInertia(fn ($page) => $page
        ->component('btl/dashboard')
        ->has('mapActivities', 1)
        ->where('mapActivities.0.nama_kegiatan', 'BTL Dealer A')
        ->has('recentActivities', 1)
        ->where('stats.total_kegiatan', 1)
        ->where('stats.total_leads', 15)
        ->where('isDealer', true)
    );
});
