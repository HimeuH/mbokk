<?php

namespace Tests\Feature;

use App\Models\FamilyTree;
use App\Models\TreeMember;
use App\Models\User;
use App\Support\PhoneNumber;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class PhoneNumberTest extends TestCase
{
    use RefreshDatabase;

    /** @return array<string, array{string, string}> */
    public static function spellings(): array
    {
        return [
            'spaces' => ['+221 77 123 45 67', '+221771234567'],
            'already clean' => ['+221771234567', '+221771234567'],
            'double zero' => ['00221 77-123-45-67', '+221771234567'],
            'no country code' => ['77 123 45 67', '+221771234567'],
            'country code without plus' => ['221771234567', '+221771234567'],
            'abroad' => ['+33 6 12 34 56 78', '+33612345678'],
        ];
    }

    #[DataProvider('spellings')]
    public function test_every_spelling_gives_one_number(string $typed, string $expected): void
    {
        $this->assertSame($expected, PhoneNumber::normalize($typed));
    }

    public function test_an_account_opens_however_the_number_is_typed(): void
    {
        $this->postJson('/api/auth/register', ['phone' => '+221 77 123 45 67', 'name' => 'Awa'])->assertCreated();
        User::sole()->forceFill(['pin_hash' => Hash::make('1234')])->save();

        $this->postJson('/api/auth/login', ['phone' => '771234567', 'pin' => '1234'])->assertOk();
    }

    public function test_another_spelling_cannot_register_the_same_number_twice(): void
    {
        $this->postJson('/api/auth/register', ['phone' => '+221771234567'])->assertCreated();

        $this->postJson('/api/auth/register', ['phone' => '00221 77 123 45 67'])->assertUnprocessable();
        $this->assertSame(1, User::count());
    }

    public function test_inviting_a_known_number_reuses_the_account(): void
    {
        $owner = User::create(['phone' => '+221770000001', 'name' => 'Owner']);
        $tree = FamilyTree::create(['name' => 'Diop', 'slug' => 'diop', 'owner_user_id' => $owner->id]);
        TreeMember::create(['family_tree_id' => $tree->id, 'user_id' => $owner->id, 'role' => 'owner']);
        $known = User::create(['phone' => '+221771234567']);
        Sanctum::actingAs($owner);

        $this->postJson('/api/trees/diop/members', ['phone' => '77 123 45 67', 'role' => 'contributor'])
            ->assertCreated()
            ->assertJsonPath('data.member.user.id', $known->id);
    }

    public function test_the_migration_cleans_old_numbers_and_leaves_duplicates_alone(): void
    {
        DB::table('users')->insert([
            ['id' => 1, 'phone' => '+221 77 111 11 11'],
            ['id' => 2, 'phone' => '+221 77 222 22 22'],
            ['id' => 3, 'phone' => '+221772222222'],
        ]);

        (require database_path('migrations/2026_12_23_090000_normalize_phone_numbers.php'))->up();

        $this->assertSame('+221771111111', User::find(1)->phone);
        $this->assertSame('+221 77 222 22 22', User::find(2)->phone);
        $this->assertSame('+221772222222', User::find(3)->phone);
    }
}
