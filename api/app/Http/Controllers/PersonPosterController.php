<?php

namespace App\Http\Controllers;

use App\Http\Resources\PersonResource;
use App\Http\Responses\ApiResponse;
use App\Models\Person;
use App\Models\TreeMember;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;

/**
 * Everything a shareable family poster can show about one person: children,
 * grandchildren and the paternal line — across trees, unlike
 * GET /trees/{slug}, so a child recorded in another family isn't dropped.
 *
 * Public route with optional auth: anonymous callers only ever get public
 * people. A tree member also gets the private people of their own trees,
 * flagged `is_public: false` — the frontend leaves those off by default.
 */
class PersonPosterController extends Controller
{
    private const MAX_ANCESTORS = 12;

    public function __invoke(Request $request, Person $person): JsonResponse
    {
        $user = $request->user('sanctum');
        $treeIds = $user
            ? TreeMember::where('user_id', $user->id)->pluck('family_tree_id')->all()
            : [];

        $visible = fn (Person $p): bool => $p->is_public || in_array($p->owning_family_tree_id, $treeIds, true);

        abort_unless($visible($person), 404);

        $person->load('children.children');

        return ApiResponse::success([
            'person' => new PersonResource($person),
            'ancestors' => PersonResource::collection($this->paternalLine($person, $visible)),
            'children' => $this->siblings($person->children, $visible)->map(fn (Person $child) => [
                'person' => new PersonResource($child),
                'children' => PersonResource::collection($this->siblings($child->children, $visible)),
            ]),
        ]);
    }

    /**
     * Eldest first: recorded rank, then birth date, then insertion order.
     *
     * @param  Collection<int, Person>  $people
     * @param  callable(Person): bool  $visible
     * @return Collection<int, Person>
     */
    private function siblings(Collection $people, callable $visible): Collection
    {
        return $people->filter($visible)
            ->sortBy(fn (Person $p) => [
                $p->birth_order ?? PHP_INT_MAX,
                $p->birth_date?->toDateString() ?? '9999',
                $p->id,
            ])
            ->values();
    }

    /**
     * Father, grandfather, … Stops at the first ancestor the caller may not
     * see: skipping over one would print a false "son of".
     *
     * @param  callable(Person): bool  $visible
     * @return Collection<int, Person>
     */
    private function paternalLine(Person $person, callable $visible): Collection
    {
        $line = collect();
        $current = $person;

        while ($line->count() < self::MAX_ANCESTORS) {
            $father = $current->parents()->where('gender', 'male')->first();

            if (! $father || ! $visible($father)) {
                break;
            }

            $line->push($father);
            $current = $father;
        }

        return $line;
    }
}
