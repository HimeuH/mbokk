<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

#[Fillable([
    'owning_family_tree_id', 'first_name', 'last_name', 'name_ar', 'gender', 'birth_order',
    'birth_date', 'death_date', 'bio', 'photo_path', 'is_public', 'created_by',
])]
class Person extends Model
{
    use HasFactory;

    protected function casts(): array
    {
        return [
            'birth_date' => 'date',
            'death_date' => 'date',
            'is_public' => 'boolean',
            'birth_order' => 'integer',
        ];
    }

    /** @return BelongsTo<FamilyTree, $this> */
    public function owningFamilyTree(): BelongsTo
    {
        return $this->belongsTo(FamilyTree::class, 'owning_family_tree_id');
    }

    /** @return BelongsTo<User, $this> */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * People this person is `parent_of`. May belong to a different family_tree
     * than this person — cross-family links are relationships, not a separate table.
     *
     * @return BelongsToMany<Person, $this>
     */
    public function children(): BelongsToMany
    {
        return $this->belongsToMany(Person::class, 'relationships', 'person_id', 'related_person_id')
            ->wherePivot('type', 'parent_of');
    }

    /** @return BelongsToMany<Person, $this> */
    public function parents(): BelongsToMany
    {
        return $this->belongsToMany(Person::class, 'relationships', 'related_person_id', 'person_id')
            ->wherePivot('type', 'parent_of');
    }

    /**
     * Spouses, in either direction — `spouse_of` rows aren't stored with a
     * canonical direction, so this merges both sides of the pivot.
     *
     * @return Collection<int, Person>
     */
    public function spouses(): Collection
    {
        $asPerson = $this->belongsToMany(Person::class, 'relationships', 'person_id', 'related_person_id')
            ->wherePivot('type', 'spouse_of')
            ->withPivot(['marriage_date', 'start_date', 'end_date'])
            ->get();

        $asRelated = $this->belongsToMany(Person::class, 'relationships', 'related_person_id', 'person_id')
            ->wherePivot('type', 'spouse_of')
            ->withPivot(['marriage_date', 'start_date', 'end_date'])
            ->get();

        return $asPerson->merge($asRelated);
    }

    public function scopePublic(Builder $query): void
    {
        $query->where('is_public', true);
    }

    /**
     * Query form of PersonPolicy::view() — public people, plus the private
     * ones of trees the user belongs to. Keep the two in step.
     */
    public function scopeVisibleTo(Builder $query, User $user): void
    {
        $query->where(fn (Builder $query) => $query
            ->where('is_public', true)
            ->orWhereIn('owning_family_tree_id', TreeMember::where('user_id', $user->id)->select('family_tree_id')));
    }

    /**
     * Creates a person and their first link together, so a lost connection
     * can't leave someone in the register attached to nobody.
     *
     * @param  array<string, mixed>  $attributes
     * @param  array{relative_id: int, relation: string, other_parent_id: int|null}|null  $relative  `relation` is what the new person is to the relative
     */
    public static function createWithRelative(array $attributes, ?array $relative): self
    {
        return DB::transaction(function () use ($attributes, $relative) {
            $person = static::create($attributes);

            if ($relative) {
                [$from, $to, $type] = match ($relative['relation']) {
                    'parent' => [$person->id, $relative['relative_id'], 'parent_of'],
                    'child' => [$relative['relative_id'], $person->id, 'parent_of'],
                    'spouse' => [$relative['relative_id'], $person->id, 'spouse_of'],
                };
                Relationship::create(['person_id' => $from, 'related_person_id' => $to, 'type' => $type]);

                if ($relative['other_parent_id']) {
                    Relationship::create([
                        'person_id' => $relative['other_parent_id'],
                        'related_person_id' => $person->id,
                        'type' => 'parent_of',
                    ]);
                }
            }

            return $person;
        });
    }

    /**
     * True if $parentId is already a descendant of $childId — i.e. adding a
     * `parent_of($parentId, $childId)` relationship would make $parentId its
     * own ancestor. Call before inserting any new parent_of relationship.
     */
    public static function wouldCreateCycle(int $parentId, int $childId): bool
    {
        if ($parentId === $childId) {
            return true;
        }

        $visited = [];
        $queue = [$parentId];

        while ($queue !== []) {
            $currentId = array_shift($queue);

            if (in_array($currentId, $visited, true)) {
                continue;
            }
            $visited[] = $currentId;

            if ($currentId === $childId) {
                return true;
            }

            $current = static::find($currentId);
            $queue = [...$queue, ...$current?->parents()->pluck('people.id')->all() ?? []];
        }

        return false;
    }
}
