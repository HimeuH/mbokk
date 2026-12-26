<?php

namespace App\Http\Requests;

use App\Models\Person;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class StorePersonRequest extends FormRequest
{
    public function authorize(): bool
    {
        $tree = $this->route('tree');

        // Owner/admin write directly; any other tree member proposes instead
        // (PersonController branches on which ability actually matched).
        return $this->user()->can('create', [Person::class, $tree])
            || $this->user()->can('proposeCreate', [Person::class, $tree]);
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'first_name' => ['required', 'string', 'max:255'],
            'last_name' => ['required', 'string', 'max:255'],
            'gender' => ['required', 'in:male,female'],
            'name_ar' => ['nullable', 'string', 'max:255'],
            'birth_order' => ['nullable', 'integer', 'between:1,200'],
            'birth_date' => ['nullable', 'date'],
            'death_date' => ['nullable', 'date', 'after_or_equal:birth_date'],
            'bio' => ['nullable', 'string'],
            'is_public' => ['boolean'],
            'photo' => ['nullable', 'image', 'max:4096'],
            // Optional: link the new person to someone in the same request.
            'relative_id' => ['nullable', 'required_with:relation', 'integer', $this->viewablePerson()],
            // What the new person is to `relative_id`.
            'relation' => ['nullable', 'required_with:relative_id', 'in:parent,child,spouse'],
            // The other parent, when adding a child.
            'other_parent_id' => [
                'nullable', 'prohibited_unless:relation,child', 'different:relative_id', 'integer', $this->viewablePerson(),
            ],
        ];
    }

    /**
     * The new person's link, or null. No cycle or duplicate check is needed
     * here, unlike StoreRelationshipRequest: someone who doesn't exist yet has
     * no other links, so they can't close a loop or repeat one.
     *
     * @return array{relative_id: int, relation: string, other_parent_id: int|null}|null
     */
    public function relative(): ?array
    {
        if (! $this->validated('relative_id')) {
            return null;
        }

        $otherParentId = $this->validated('other_parent_id');

        return [
            'relative_id' => (int) $this->validated('relative_id'),
            'relation' => $this->validated('relation'),
            'other_parent_id' => $otherParentId ? (int) $otherParentId : null,
        ];
    }

    /**
     * Same rule as StoreRelationshipRequest: the relative may belong to any
     * tree but must be viewable, and a hidden one reads like an unknown id.
     */
    private function viewablePerson(): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail): void {
            $person = is_numeric($value) ? Person::find((int) $value) : null;

            if (! $person || ! $this->user()->can('view', $person)) {
                $fail('validation.exists')->translate();
            }
        };
    }
}
