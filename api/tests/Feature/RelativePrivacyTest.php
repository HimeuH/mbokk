<?php

namespace Tests\Feature;

use App\Models\FamilyTree;
use App\Models\Person;
use App\Models\Relationship;
use App\Models\TreeMember;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** A private person must not leak through the public people they're linked to. */
class RelativePrivacyTest extends TestCase
{
    use RefreshDatabase;

    private User $owner;

    private User $outsider;

    private Person $grandfather;

    private Person $hidden;

    private Person $grandson;

    private Person $outsidersPerson;

    protected function setUp(): void
    {
        parent::setUp();

        [$this->owner, $tree] = $this->makeFamily('syll');
        [$this->outsider, $otherTree] = $this->makeFamily('autre');

        $this->grandfather = $this->makePerson($tree, 'Grandfather');
        $this->hidden = $this->makePerson($tree, 'Hidden', false);
        $this->grandson = $this->makePerson($tree, 'Grandson');
        $this->outsidersPerson = $this->makePerson($otherTree, 'Outsider person');

        foreach ([[$this->grandfather, $this->hidden], [$this->hidden, $this->grandson]] as [$parent, $child]) {
            Relationship::create(['person_id' => $parent->id, 'related_person_id' => $child->id, 'type' => 'parent_of']);
        }
    }

    /** @return array{0: User, 1: FamilyTree} */
    private function makeFamily(string $slug): array
    {
        $user = User::factory()->create();
        $tree = FamilyTree::create(['name' => $slug, 'slug' => $slug, 'owner_user_id' => $user->id]);
        TreeMember::create(['family_tree_id' => $tree->id, 'user_id' => $user->id, 'role' => 'owner']);

        return [$user, $tree];
    }

    private function makePerson(FamilyTree $tree, string $name, bool $public = true): Person
    {
        return Person::create([
            'owning_family_tree_id' => $tree->id,
            'first_name' => $name,
            'last_name' => 'Nom',
            'gender' => 'male',
            'is_public' => $public,
            'created_by' => $tree->owner_user_id,
        ]);
    }

    public function test_relations_list_hides_private_relatives_from_outsiders_only(): void
    {
        $url = "/api/people/{$this->grandfather->id}/relationships";

        Sanctum::actingAs($this->outsider);
        $this->getJson($url)->assertOk()->assertJsonCount(0, 'data');

        Sanctum::actingAs($this->owner);
        $this->getJson($url)->assertJsonCount(1, 'data')->assertJsonFragment(['first_name' => 'Hidden']);
    }

    public function test_finder_never_routes_an_outsider_through_a_private_person(): void
    {
        $url = "/api/people/{$this->grandfather->id}/relationship/{$this->grandson->id}";

        Sanctum::actingAs($this->outsider);
        $this->getJson($url)->assertOk()->assertJsonPath('data.path', null);

        Sanctum::actingAs($this->owner);
        $this->getJson($url)->assertJsonCount(2, 'data.path');
    }

    public function test_linking_by_id_does_not_reveal_a_private_person(): void
    {
        Sanctum::actingAs($this->outsider);
        $url = "/api/people/{$this->outsidersPerson->id}/relationships";

        $private = $this->postJson($url, ['related_person_id' => $this->hidden->id, 'type' => 'spouse_of'])->assertStatus(422);
        $unknown = $this->postJson($url, ['related_person_id' => 999999, 'type' => 'spouse_of'])->assertStatus(422);
        $this->assertSame($unknown->json(), $private->json());

        // Cross-family links to public people still work.
        $this->postJson($url, ['related_person_id' => $this->grandson->id, 'type' => 'spouse_of'])->assertCreated();
    }
}
