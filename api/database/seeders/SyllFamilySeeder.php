<?php

namespace Database\Seeders;

use App\Models\FamilyTree;
use App\Models\Person;
use App\Models\Relationship;
use App\Models\TreeMember;
use App\Models\User;
use App\Support\PhoneNumber;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * The Syll family of Taïba, transcribed from the family's own posters
 * (received 2026-12-22). Names stay in Arabic script exactly as the posters
 * spell them: `name_ar` is the full printed name, and first/last name hold the
 * same words split, because no Latin spelling was supplied and none was guessed.
 *
 * Where two posters disagree:
 *  - Sëriñ Marne's sons: one poster lists 17, another 16 (without مود خلفه).
 *    All 17 are kept. The 17-name poster prints مد نمب twice (4 and 15); the
 *    other has بي صل in fourth place, which is used here.
 *  - His daughters: a poster titled "16" skips number 11, so 15 are recorded.
 *  - Bamba Fakhoudia's 16th child (شيخ جوب بيول) is on one of two posters.
 *
 * `birth_order` is the posters' numbering, which lists sons before daughters.
 *
 * Safe to re-run: does nothing once the tree has people in it. In production
 * pass SEED_OWNER_PHONE so the tree belongs to a real account (docs/deploy-api.md).
 */
class SyllFamilySeeder extends Seeder
{
    private const SURNAME = 'سل';

    private FamilyTree $tree;

    public function run(): void
    {
        DB::transaction(function () {
            $owner = User::firstOrCreate(
                ['phone' => PhoneNumber::normalize(env('SEED_OWNER_PHONE') ?: '+221770000002')],
                ['name' => 'Admin Syll'],
            );

            $this->tree = FamilyTree::firstOrCreate(['slug' => 'syll'], [
                'name' => 'Famille Syll · جبوتك سل',
                'description' => 'Descendance d\'احمد دمب مار سل et branches de Taïba, d\'après les affiches de la famille.',
                'owner_user_id' => $owner->id,
            ]);

            if ($this->tree->people()->exists()) {
                $this->command?->warn('Famille Syll déjà présente — rien à faire.');

                return;
            }

            TreeMember::firstOrCreate(
                ['family_tree_id' => $this->tree->id, 'user_id' => $owner->id],
                ['role' => 'owner'],
            );

            foreach ($this->branches() as $root) {
                $this->plant($root);
            }

            $this->linkToMbacke();
        });
    }

    /**
     * Each node: [full name, gender, options]. Options: `last` (surname, Syll by
     * default), `born`, `died`, `kids`.
     *
     * @param  array{0: string, 1: string, 2?: array<string, mixed>}  $node
     */
    private function plant(array $node, ?Person $parent = null, ?int $rank = null): void
    {
        [$name, $gender] = $node;
        $options = $node[2] ?? [];
        $last = $options['last'] ?? self::SURNAME;

        $person = Person::create([
            'owning_family_tree_id' => $this->tree->id,
            'first_name' => $this->withoutSurname($name, $last),
            'last_name' => $last,
            'name_ar' => $name,
            'gender' => $gender === 'm' ? 'male' : 'female',
            'birth_order' => $rank,
            'birth_date' => isset($options['born']) ? "{$options['born']}-01-01" : null,
            'death_date' => isset($options['died']) ? "{$options['died']}-01-01" : null,
            'is_public' => true,
            'created_by' => $this->tree->owner_user_id,
        ]);

        if ($parent) {
            Relationship::create([
                'person_id' => $parent->id,
                'related_person_id' => $person->id,
                'type' => 'parent_of',
            ]);
        }

        foreach ($options['kids'] ?? [] as $index => $child) {
            $this->plant($child, $person, $index + 1);
        }
    }

    /** The posters write the surname both سل and صل. */
    private function withoutSurname(string $name, string $last): string
    {
        $endings = $last === self::SURNAME ? ['سل', 'صل'] : [$last];
        $words = explode(' ', $name);

        if ($last !== '' && count($words) > 1 && in_array(end($words), $endings, true)) {
            array_pop($words);
        }

        return implode(' ', $words);
    }

    /**
     * The poster names خر بر as mother of "عبد الصمد, son of Shaykh al-Khadim" —
     * already recorded in the Mbacké tree, so link him instead of copying him.
     */
    private function linkToMbacke(): void
    {
        $mother = $this->tree->people()->where('name_ar', 'شغن خر بر صل')->sole();
        $son = Person::where('first_name', 'Cheikh Abdou Samad')
            ->whereHas('owningFamilyTree', fn ($query) => $query->where('slug', 'mbacke'))
            ->first();

        if (! $son) {
            $this->plant(['شرج عبد الصمد ابن شيخ الخديم', 'm', ['last' => 'مباكي']], $mother, 1);

            return;
        }

        if (! $son->name_ar) {
            $son->update(['name_ar' => 'شرج عبد الصمد']);
        }

        Relationship::firstOrCreate([
            'person_id' => $mother->id,
            'related_person_id' => $son->id,
            'type' => 'parent_of',
        ]);
    }

    /** @return list<array{0: string, 1: string, 2?: array<string, mixed>}> */
    private function branches(): array
    {
        return [
            ['احمد دمب مار سل', 'm', ['kids' => [
                ['سرين مصمب اشت سل', 'm'],
                ['سرين مور خر سل', 'm'],
                ['سرين مرنه مصمب خر سل', 'm', ['kids' => $this->childrenOfMarne()]],
                ['سرين بمب فاخوجا سل', 'm', ['born' => 1873, 'died' => 1950, 'kids' => $this->childrenOfBamba()]],
                ['سرين مسير فاخوجا', 'm'],
                ['سرين جنك مرم سل', 'm'],
                ['سرين مختار بند سل', 'm'],
                ['شخن خر سل', 'f'],
                ['شخن مام جنك سل', 'f'],
                ['شخن فاط سل', 'f'],
                ['شخن زينب سل', 'f'],
                ['شخن كجك سل', 'f'],
            ]]],

            // Poster "الشيخ طيب كلوم". Genders of بل ندات, قت صل دغت and دام زي
            // aren't stated: read from their place after the sons.
            ['مختار انت كمب فال سل', 'm', ['kids' => [
                ['سرين مور دمب جور سل', 'm', ['kids' => [
                    ['مكمب لي سل', 'm', ['kids' => [
                        ['مسير انت بي', 'm'],
                        ['مور كمب لوب', 'm'],
                        ['شخن دمب سل', 'f'],
                        ['شخن جب سل', 'f'],
                    ]]],
                    ['مام برا كنه سل', 'm', ['kids' => [
                        ['شرج مد صل', 'm'],
                        ['شرج مختار قج', 'm'],
                        ['بل ندات صل', 'f'],
                        ['قت صل دغت', 'f'],
                    ]]],
                    ['مختار جاي دك', 'm', ['kids' => [
                        ['مصمب كمب طيب', 'm'],
                        ['فاط ببا سل', 'f'],
                        ['خر باط سل', 'f'],
                        ['دام زي سل', 'f'],
                    ]]],
                ]]],
            ]]],

            // Poster "طيب بب": a father-to-son chain, eldest ancestor first here.
            // Its three numbered names (مود كمب ءان, مختار كمب ءان, مسير مريم)
            // are left out: the poster doesn't make clear whose children they are.
            ['مدمب جلين موجرجي', 'm', ['kids' => [
                ['مختار', 'm', ['kids' => [
                    ['مسير فاطم اندل', 'm', ['kids' => [
                        ['مصمب انت طر', 'm'],
                    ]]],
                ]]],
            ]]],
        ];
    }

    /** @return list<array{0: string, 1: string}> */
    private function childrenOfMarne(): array
    {
        return [
            ['شرج دام فاط', 'm'],
            ['شرج مور خر', 'm'],
            ['شرج مور جاز', 'm'],
            ['شرج بي صل', 'm'],
            ['شرج مود زينب', 'm'],
            ['شرج شيخ باب', 'm'],
            ['شرج متار بند', 'm'],
            ['شرج بيج خر بي', 'm'],
            ['شيخ خر بي', 'm'],
            ['شرج مود خلفه', 'm'],
            ['شرج مرتضي', 'm'],
            ['شرج طر صل', 'm'],
            ['شرج عثمان صل', 'm'],
            ['شرج دقل صل', 'm'],
            ['شرج مد نمب', 'm'],
            ['شرج طيب غي', 'm'],
            ['شرج قال صل', 'm'],
            ['شخن فال صل', 'f'],
            ['شخن مريم بل صل', 'f'],
            ['خر جخت صل', 'f'],
            ['شخن سود صل', 'f'],
            ['شخن أمل صل', 'f'],
            ['انت طر صل', 'f'],
            ['شخن انت جه', 'f'],
            ['شخن چك صل', 'f'],
            ['شخن زينب صل', 'f'],
            ['شخن جك صل', 'f'],
            ['اشت كبرى', 'f'],
            ['اشت صغرى', 'f'],
            ['عشت صمب', 'f'],
            ['عشت ساسم', 'f'],
            ['شخن مار صل', 'f'],
        ];
    }

    /**
     * Grandchildren come through the daughters, so they carry their father's
     * surname when the poster prints one, and none when it doesn't.
     *
     * @return list<array{0: string, 1: string, 2?: array<string, mixed>}>
     */
    private function childrenOfBamba(): array
    {
        $mbacke = ['last' => 'مباكي'];
        $diakhate = ['last' => 'جخت'];
        $unknown = ['last' => ''];

        return [
            ['شرج مسير انت مجم', 'm'],
            ['شرج مور خر صل', 'm'],
            ['شرج شيخ جخت صل', 'm'],
            ['شرج مصطفي صل', 'm'],
            ['شغن خر بر صل', 'f'], // her son: linkToMbacke()
            ['شغن قر دار صل', 'f', ['kids' => [
                ['شغن ميمونة الصغرى', 'f', $unknown],
            ]]],
            ['مام انت صل', 'f', ['kids' => [
                ['شرج عباس كد', 'm', $unknown],
                ['شخن مباكي', 'f', $unknown],
            ]]],
            ['سغن خد صل', 'f', ['kids' => [
                ['شرج بك جخت', 'm', $diakhate],
                ['مصطفي جخت', 'm', $diakhate],
                ['الحاج جخت', 'm', $diakhate],
                ['ابوا جخت', 'm', $diakhate],
                ['شخن دب', 'f', $diakhate],
                ['خر جخت', 'f', $diakhate],
                ['عست جخت', 'f', $diakhate],
                ['قبج جخت', 'f', $diakhate],
            ]]],
            ['مام دمب صل', 'f', ['kids' => [
                ['مام خر بص', 'f', ['last' => 'بص']],
                ['بنت بص', 'f', ['last' => 'بص']],
                ['شرج الامين مباكي', 'm', $mbacke],
            ]]],
            ['شغن مار صل', 'f', ['kids' => [
                ['شرج خليل مباكي فاضل', 'm', $mbacke],
                ['شرج صديق مباكي مرتضي', 'm', $mbacke],
                ['شخن جوب مباكي', 'f', $mbacke],
                ['شخن بال مباكي', 'f', $mbacke],
            ]]],
            ['شغن لب صل', 'f', ['kids' => [
                ['صديق بي', 'm', $unknown],
                ['شرج بار بك', 'm', $unknown],
            ]]],
            ['شغن جوب صل', 'f', ['kids' => [
                ['شغن ديدان صل', 'f'],
                ['شخن ندذيم كن بنت', 'f', ['last' => 'كن']],
                ['شرج مور ورق كن', 'm', ['last' => 'كن']],
            ]]],
            ['شغن فاط انت مجم', 'f', ['kids' => [
                ['شغن موم طر', 'f', $unknown],
                ['شغن دي جوب صل', 'f'],
            ]]],
            ['شغن أمه بل صل', 'f', ['kids' => [
                ['شرج مصطفي أمه', 'm'],
                ['شرج بشير صل', 'm'],
                ['شعيب صل', 'm'],
                ['ابير صل', 'm'],
            ]]],
            ['شغن بنت صل', 'f', ['kids' => [
                ['مام أمه مباكي', 'f', $mbacke],
                ['شغن اشت مباكي', 'f', $mbacke],
                ['شغن اشت مباكي', 'f', $mbacke],
            ]]],
            ['شرج شيخ جوب بيول', 'm'],
        ];
    }
}
