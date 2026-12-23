import { render, screen } from "@testing-library/react-native";
import { ProposalCard } from "@/components/proposal-card";
import { buildFamily } from "@/lib/family";
import { I18n } from "@/lib/i18n";
import { readablePhone } from "@/lib/phone";
import type { EditProposal, Person } from "@/lib/types";
import { whatsappUrl } from "@/lib/whatsapp";

const moussa: Person = {
  id: 3,
  owning_family_tree_id: 1,
  first_name: "Moussa",
  last_name: "Diop",
  name_ar: null,
  gender: "male",
  birth_order: null,
  birth_date: "1890-01-01",
  death_date: null,
  bio: "Cultivateur.",
  photo_url: null,
  is_public: true,
};
const proposal: EditProposal = {
  id: 1,
  proposer: { id: 2, name: "Ibou", phone: "+221770000000" },
  target_type: "person",
  target_id: 3,
  action: "update",
  fields: null,
  relative: null,
  photo_url: null,
  status: "pending",
  created_at: "2026-12-20T10:00:00Z",
};
const show = (changes: Partial<EditProposal>) =>
  render(<ProposalCard proposal={{ ...proposal, ...changes }} family={buildFamily([moussa], [])} edges={[]} onAnswer={() => {}} />, {
    wrapper: I18n,
  });

test("WhatsApp gets a bare number and the whole message", () => {
  expect(whatsappUrl("+221 77 555 01 42", "a & b\nc")).toBe("https://wa.me/221775550142?text=a%20%26%20b%0Ac");
  expect(readablePhone("+221775550142")).toBe("+221 77 555 01 42");
});

test("a change shows each new value, and leaves out what stays the same", async () => {
  await show({ fields: { first_name: "Moussa", last_name: "Diop", birth_date: "1890-01-01", is_public: "1", bio: "Imam à Taïba.", death_date: "1950-01-01" } });
  expect(screen.getByText("Imam à Taïba.")).toBeOnTheScreen();
  expect(screen.getByText("1950")).toBeOnTheScreen();
  expect(screen.queryByText("1890")).toBeNull();
  expect(screen.queryByText("Tout le monde")).toBeNull();
});

test("making someone visible to everyone is said out loud before approval", async () => {
  await show({ action: "create", target_id: null, fields: { first_name: "Awa", last_name: "Diop", gender: "female", is_public: true }, relative: { relative_id: 3, relation: "child", other_parent_id: null } });
  expect(screen.getByText("Tout le monde")).toBeOnTheScreen();
  expect(screen.getByText("Fille de Moussa Diop")).toBeOnTheScreen();
});
