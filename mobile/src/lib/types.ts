// Mirrors the API Resources (api/app/Http/Resources). Keep both in step.

export type TreeRole = "owner" | "admin" | "contributor";

export interface User {
  id: number;
  name: string | null;
  phone: string;
  has_pin: boolean;
}

export interface FamilyTree {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  owner_user_id: number;
  role?: TreeRole;
  pending_proposals_count?: number | null;
  pending_access_requests_count?: number | null;
}

export interface AuthResult {
  user: User;
  token: string;
}

export interface Person {
  id: number;
  owning_family_tree_id: number;
  first_name: string;
  last_name: string;
  /** Full name in Arabic script as the family writes it, title included. */
  name_ar: string | null;
  gender: "male" | "female";
  /** Rank among siblings, 1 = eldest. */
  birth_order: number | null;
  birth_date: string | null;
  death_date: string | null;
  bio: string | null;
  photo_url: string | null;
  is_public: boolean;
  /** Only on search results and public profiles. */
  family_tree?: { id: number; name: string; slug: string };
}

export interface Edge {
  id: number;
  /** The parent, for `parent_of`. */
  person_id: number;
  related_person_id: number;
  type: "parent_of" | "spouse_of";
}

export interface Relationship extends Edge {
  person: Person;
  related_person: Person;
}

export interface TreeDetail {
  tree: FamilyTree;
  people: Person[];
  relationships: Edge[];
  is_member: boolean;
  role: TreeRole | null;
}

export type Relation = "parent" | "child" | "spouse";

export interface EditProposal {
  id: number;
  proposer?: { id: number; name: string | null; phone: string };
  target_type: "person" | "relationship";
  target_id: number | null;
  action: "create" | "update" | "delete";
  fields: Record<string, string | number | boolean | null> | null;
  photo_url: string | null;
  /** The link a proposed person comes with. */
  relative: { relative_id: number; relation: Relation; other_parent_id: number | null } | null;
  status: "pending" | "approved" | "rejected";
  created_at: string;
}

export interface TreeMember {
  id: number;
  role: TreeRole;
  user: { id: number; name: string | null; phone: string };
}

/** Someone who lost their way in and asks for a new invitation. */
export interface AccessRequest {
  id: number;
  phone: string;
  message: string | null;
  created_at: string;
}
