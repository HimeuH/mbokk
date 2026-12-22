<?php

namespace Tests\Feature;

use App\Models\FamilyTree;
use App\Models\Person;
use App\Models\Relationship;
use App\Models\TreeMember;
use App\Models\User;
use Database\Seeders\FamilyTreeSeeder;
use Database\Seeders\SyllFamilySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PersonPosterTest extends TestCase
{
    use RefreshDatabase;

    private User $owner;

    private FamilyTree $tree;

    protected function setUp(): void
    {
        parent::setUp();

        $this->owner = User::factory()->create();
        $this->tree = $this->makeTree('syll');
        TreeMember::create(['family_tree_id' => $this->tree->id, 'user_id' => $this->owner->id, 'role' => 'owner']);
    }

    private function makeTree(string $slug): FamilyTree
    {
        return FamilyTree::create(['name' => $slug, 'slug' => $slug, 'owner_user_id' => $this->owner->id]);
    }

    private function makePerson(string $name, array $overrides = []): Person
    {
        return Person::create([
            'owning_family_tree_id' => $this->tree->id,
            'first_name' => $name,
            'last_name' => 'Syll',
            'gender' => 'male',
            'is_public' => true,
            'created_by' => $this->owner->id,
            ...$overrides,
        ]);
    }

    private function link(Person $parent, Person $child): void
    {
        Relationship::create(['person_id' => $parent->id, 'related_person_id' => $child->id, 'type' => 'parent_of']);
    }

    public function test_children_are_ordered_by_rank_then_birth_date(): void
    {
        $father = $this->makePerson('Father');
        $this->link($father, $this->makePerson('Unranked young', ['birth_date' => '1950-01-01']));
        $this->link($father, $this->makePerson('Second', ['birth_order' => 2]));
        $this->link($father, $this->makePerson('Unranked old', ['birth_date' => '1900-01-01']));
        $this->link($father, $this->makePerson('First', ['birth_order' => 1]));

        $names = $this->getJson("/api/people/{$father->id}/poster")
            ->assertOk()
            ->json('data.children.*.person.first_name');

        $this->assertSame(['First', 'Second', 'Unranked old', 'Unranked young'], $names);
    }

    public function test_children_recorded_in_another_tree_are_included(): void
    {
        $mother = $this->makePerson('Mother', ['gender' => 'female']);
        $this->link($mother, $this->makePerson('Elsewhere', ['owning_family_tree_id' => $this->makeTree('mbacke')->id]));

        $this->getJson("/api/people/{$mother->id}/poster")
            ->assertJsonPath('data.children.0.person.first_name', 'Elsewhere');
    }

    public function test_private_relatives_are_only_sent_to_members_of_their_tree(): void
    {
        $father = $this->makePerson('Father');
        $child = $this->makePerson('Child');
        $this->link($father, $this->makePerson('Private child', ['is_public' => false]));
        $this->link($father, $child);
        $this->link($child, $this->makePerson('Private grandchild', ['is_public' => false]));

        $url = "/api/people/{$father->id}/poster";

        $this->getJson($url)->assertOk()->assertJsonMissing(['is_public' => false]);
        $this->withToken(User::factory()->create()->createToken('t')->plainTextToken)
            ->getJson($url)->assertJsonMissing(['is_public' => false]);

        $this->app['auth']->forgetGuards();
        $this->withToken($this->owner->createToken('t')->plainTextToken)
            ->getJson($url)
            ->assertJsonFragment(['first_name' => 'Private child'])
            ->assertJsonFragment(['first_name' => 'Private grandchild']);
    }

    public function test_private_person_has_no_public_poster(): void
    {
        $person = $this->makePerson('Hidden', ['is_public' => false]);

        $this->getJson("/api/people/{$person->id}/poster")->assertNotFound();
    }

    public function test_paternal_line_stops_at_a_private_ancestor(): void
    {
        $person = $this->makePerson('Person');
        $father = $this->makePerson('Father');
        $grandfather = $this->makePerson('Grandfather', ['is_public' => false]);
        $this->link($this->makePerson('Mother', ['gender' => 'female']), $person);
        $this->link($father, $person);
        $this->link($grandfather, $father);
        $this->link($this->makePerson('Great-grandfather'), $grandfather);

        $names = $this->getJson("/api/people/{$person->id}/poster")->json('data.ancestors.*.first_name');

        $this->assertSame(['Father'], $names);
    }

    public function test_arabic_name_and_rank_can_be_saved_cleared_and_searched(): void
    {
        $person = $this->makePerson('Bamba');
        $url = "/api/trees/syll/people/{$person->id}";

        $this->actingAs($this->owner)->putJson($url, ['name_ar' => 'سرين بمب فاخوجا', 'birth_order' => 4])
            ->assertOk()
            ->assertJsonPath('data.birth_order', 4);
        $this->getJson('/api/search?q='.urlencode('فاخوجا'))
            ->assertJsonPath('data.people.0.name_ar', 'سرين بمب فاخوجا');

        $this->putJson($url, ['name_ar' => '', 'birth_order' => ''])
            ->assertOk()
            ->assertJsonPath('data.name_ar', null)
            ->assertJsonPath('data.birth_order', null);
    }

    public function test_syll_seeder_links_to_mbacke_and_is_safe_to_rerun(): void
    {
        $this->tree->delete();
        $this->seed([FamilyTreeSeeder::class, SyllFamilySeeder::class]);
        $count = Person::count();
        $this->seed(SyllFamilySeeder::class);
        $this->assertSame($count, Person::count());

        $marne = Person::where('name_ar', 'سرين مرنه مصمب خر سل')->sole();
        $this->assertCount(32, $marne->children);

        $mother = Person::where('name_ar', 'شغن خر بر صل')->sole();
        $this->assertSame('mbacke', $mother->children->sole()->owningFamilyTree->slug);
    }
}
