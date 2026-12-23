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
