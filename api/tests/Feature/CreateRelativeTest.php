<?php

namespace Tests\Feature;

use App\Models\EditProposal;
use App\Models\FamilyTree;
use App\Models\Person;
use App\Models\TreeMember;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class CreateRelativeTest extends TestCase
{
    use RefreshDatabase;

    private FamilyTree $tree;

    private User $owner;

    private User $contributor;

    private Person $moussa;

    protected function setUp(): void
    {
        parent::setUp();

        $this->owner = User::factory()->create();
        $this->contributor = User::factory()->create();
        $this->tree = $this->makeTree('diop', $this->owner);
        TreeMember::create([
            'family_tree_id' => $this->tree->id,
            'user_id' => $this->contributor->id,
            'role' => 'contributor',
        ]);
        $this->moussa = $this->makePerson('Moussa');
    }

    private function makeTree(string $slug, User $owner): FamilyTree
    {
        $tree = FamilyTree::create(['name' => $slug, 'slug' => $slug, 'owner_user_id' => $owner->id]);
        TreeMember::create(['family_tree_id' => $tree->id, 'user_id' => $owner->id, 'role' => 'owner']);

        return $tree;
    }

    private function makePerson(string $name, array $overrides = []): Person
    {
        return Person::create([
            'owning_family_tree_id' => $this->tree->id,
            'first_name' => $name,
            'last_name' => 'Diop',
            'gender' => 'male',
            'created_by' => $this->owner->id,
            ...$overrides,
        ]);
    }

    private function add(array $fields)
    {
        return $this->postJson("/api/trees/{$this->tree->slug}/people", [
            'first_name' => 'Awa', 'last_name' => 'Diop', 'gender' => 'female', ...$fields,
        ]);
    }

    private function assertLink(int $from, int $to, string $type): void
    {
        $this->assertDatabaseHas('relationships', ['person_id' => $from, 'related_person_id' => $to, 'type' => $type]);
    }

    public static function relations(): array
    {
        return [
            'parent' => ['parent', 'parent_of', true],
            'child' => ['child', 'parent_of', false],
            'spouse' => ['spouse', 'spouse_of', false],
        ];
    }

    #[DataProvider('relations')]
    public function test_the_person_and_the_link_are_created_together(string $relation, string $type, bool $newFirst): void
    {
        Sanctum::actingAs($this->owner);

        $id = $this->add(['relative_id' => $this->moussa->id, 'relation' => $relation])
            ->assertCreated()
            ->json('data.id');

        $newFirst ? $this->assertLink($id, $this->moussa->id, $type) : $this->assertLink($this->moussa->id, $id, $type);
        $this->assertDatabaseCount('relationships', 1);
    }

    public function test_a_child_can_be_given_both_parents(): void
    {
        $fatou = $this->makePerson('Fatou', ['gender' => 'female']);
        Sanctum::actingAs($this->owner);

        $id = $this->add([
            'relative_id' => $this->moussa->id, 'relation' => 'child', 'other_parent_id' => $fatou->id,
        ])->assertCreated()->json('data.id');

        $this->assertLink($this->moussa->id, $id, 'parent_of');
        $this->assertLink($fatou->id, $id, 'parent_of');
    }

    public function test_a_contributors_link_waits_for_approval_with_the_person(): void
    {
        $fatou = $this->makePerson('Fatou', ['gender' => 'female']);
        Sanctum::actingAs($this->contributor);

        $proposalId = $this->add([
            'relative_id' => $this->moussa->id, 'relation' => 'child', 'other_parent_id' => $fatou->id,
        ])
            ->assertStatus(202)
            ->assertJsonPath('data.relative.relation', 'child')
            ->assertJsonMissingPath('data.fields.relative_id')
            ->json('data.id');
        $this->assertDatabaseCount('relationships', 0);
        $this->assertDatabaseMissing('people', ['first_name' => 'Awa']);

        Sanctum::actingAs($this->owner);
        $this->postJson("/api/proposals/{$proposalId}/approve", ['pin' => '1234'])->assertOk();

        $awa = Person::where('first_name', 'Awa')->sole();
        $this->assertLink($this->moussa->id, $awa->id, 'parent_of');
        $this->assertLink($fatou->id, $awa->id, 'parent_of');
    }

    public function test_the_reviewer_can_see_a_proposed_photo(): void
    {
        Storage::fake('public');
        Sanctum::actingAs($this->contributor);

        $proposal = $this->add([
            'relative_id' => $this->moussa->id,
            'relation' => 'child',
            'photo' => UploadedFile::fake()->createWithContent('awa.png', base64_decode(
                'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
            )),
        ])->assertStatus(202)->json('data');

        $this->assertStringContainsString($proposal['fields']['photo_path'], $proposal['photo_url']);
        $this->assertNull($this->add([])->json('data.photo_url'));
    }

    public function test_a_proposal_whose_relative_was_deleted_stays_pending(): void
    {
        Sanctum::actingAs($this->contributor);
        $proposalId = $this->add(['relative_id' => $this->moussa->id, 'relation' => 'child'])->json('data.id');
        $this->moussa->delete();

        Sanctum::actingAs($this->owner);
        $this->postJson("/api/proposals/{$proposalId}/approve", ['pin' => '1234'])->assertUnprocessable();

        $this->assertSame('pending', EditProposal::findOrFail($proposalId)->status);
        $this->assertDatabaseMissing('people', ['first_name' => 'Awa']);
    }

    public function test_a_public_person_of_another_family_can_be_the_relative_but_not_a_private_one(): void
    {
        $other = $this->makeTree('fall', User::factory()->create());
        $public = $this->makePerson('Ibou', ['owning_family_tree_id' => $other->id]);
        $private = $this->makePerson('Omar', ['owning_family_tree_id' => $other->id, 'is_public' => false]);
        Sanctum::actingAs($this->owner);

        $this->add(['relative_id' => $public->id, 'relation' => 'spouse'])->assertCreated();

        $hidden = $this->add(['relative_id' => $private->id, 'relation' => 'child'])->assertUnprocessable();
        $unknown = $this->add(['relative_id' => 999999, 'relation' => 'child'])->assertUnprocessable();
        $this->assertSame($unknown->json('errors'), $hidden->json('errors'));

        $this->add([
            'relative_id' => $this->moussa->id, 'relation' => 'child', 'other_parent_id' => $private->id,
        ])->assertJsonValidationErrors('other_parent_id');
    }

    public function test_incomplete_or_contradictory_links_are_refused_and_nobody_is_created(): void
    {
        Sanctum::actingAs($this->owner);
        $id = $this->moussa->id;

        $this->add(['relative_id' => $id])->assertJsonValidationErrors('relation');
        $this->add(['relation' => 'child'])->assertJsonValidationErrors('relative_id');
        $this->add(['relative_id' => $id, 'relation' => 'cousin'])->assertJsonValidationErrors('relation');
        $this->add(['relative_id' => $id, 'relation' => 'child', 'other_parent_id' => $id])
            ->assertJsonValidationErrors('other_parent_id');
        $this->add(['relative_id' => $id, 'relation' => 'spouse', 'other_parent_id' => $id])
            ->assertJsonValidationErrors('other_parent_id');

        $this->assertDatabaseMissing('people', ['first_name' => 'Awa']);
    }
}
