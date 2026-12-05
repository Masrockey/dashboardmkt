<?php

use App\Enums\UserRole;
use App\Models\Brand;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

test('superadmin can create a brand with an uploaded pinpoint image', function () {
    Storage::fake('public');
    $user = User::factory()->create(['role' => UserRole::Superadmin]);
    $file = UploadedFile::fake()->image('pinpoint.png');

    $response = $this->actingAs($user)->post(route('brands.store'), [
        'nama_brand' => 'HONDA TEST',
        'category_id' => null,
        'icon_map' => $file,
    ]);

    $response->assertRedirect(route('brands.index'));

    $brand = Brand::where('nama_brand', 'HONDA TEST')->first();
    expect($brand)->not->toBeNull();
    expect($brand->icon_map)->not->toBeNull();
    expect($brand->icon_map_url)->toContain('/storage/icons/brands/');
    Storage::disk('public')->assertExists($brand->icon_map);
});

test('superadmin can replace and remove a brand pinpoint image', function () {
    Storage::fake('public');
    $user = User::factory()->create(['role' => UserRole::Superadmin]);

    $initialFile = UploadedFile::fake()->image('pin-old.png');
    $initialPath = $initialFile->store('icons/brands', 'public');

    $brand = Brand::create([
        'nama_brand' => 'YAMAHA TEST',
        'category_id' => null,
        'icon_map' => $initialPath,
    ]);

    $newFile = UploadedFile::fake()->image('pin-new.png');
    $response = $this->actingAs($user)->post(route('brands.update', $brand), [
        '_method' => 'PUT',
        'nama_brand' => 'YAMAHA TEST',
        'category_id' => null,
        'icon_map' => $newFile,
    ]);

    $response->assertRedirect(route('brands.index'));
    $brand->refresh();

    expect($brand->icon_map)->not->toBe($initialPath);
    Storage::disk('public')->assertMissing($initialPath);
    Storage::disk('public')->assertExists($brand->icon_map);

    $replacedPath = $brand->icon_map;
    $removeResponse = $this->actingAs($user)->post(route('brands.update', $brand), [
        '_method' => 'PUT',
        'nama_brand' => 'YAMAHA TEST',
        'category_id' => null,
        'remove_icon_map' => 1,
    ]);

    $removeResponse->assertRedirect(route('brands.index'));
    $brand->refresh();

    expect($brand->icon_map)->toBeNull();
    expect($brand->icon_map_url)->toBeNull();
    Storage::disk('public')->assertMissing($replacedPath);
});

test('deleting a brand also deletes its pinpoint image from storage', function () {
    Storage::fake('public');
    $user = User::factory()->create(['role' => UserRole::Superadmin]);

    $file = UploadedFile::fake()->image('pin-delete.png');
    $path = $file->store('icons/brands', 'public');

    $brand = Brand::create([
        'nama_brand' => 'VESPA TEST',
        'category_id' => null,
        'icon_map' => $path,
    ]);

    $response = $this->actingAs($user)->delete(route('brands.destroy', $brand));

    $response->assertRedirect(route('brands.index'));
    $this->assertDatabaseMissing('brands', ['id' => $brand->id]);
    Storage::disk('public')->assertMissing($path);
});
