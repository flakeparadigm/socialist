# Glossary — SociaList v1

These terms are used verbatim in code, SDL, UI copy and stories. The display name is "SociaList". The UI forms of terms are mapped in `EXPERIENCE.md`.

- **User** — A person with an account.
- **Admin** — A User whose account carries the admin role, which grants system controls (Invite links, the user list). In v1 the only Admin is the builder. The app can never grant the role.
- **Friends** — Two Users who have agreed to share with each other. Friendship is mutual, and it is required before either User can give the other access to a List. On a shared-open List, everyone with access sees every Item, whether or not they are Friends with its author.
- **Friend request** — A request from one User to another to become Friends. It takes effect only when the recipient accepts it.
- **Invite link** — A one-time, 7-day link that lets one person create an account. It is the only way to create an account.
- **List** — A container of Items, with one Owner, a Name and a Visibility.
- **Owner** — The User who manages a List: its metadata (name, Visibility, access list) and the state of its Items. Each List has exactly one Owner.
- **Contributor** — A User other than the Owner who has access to a List and may add Items to it. In v1 everyone with access is a Contributor, and there is no read-only access.
- **Item** — The unit of sharing: a required Title and an optional Link. An Item belongs to one List and has one author.
- **Visibility** — The List setting for who besides the Owner can see the List:
  - **private:** no one.
  - **shared-limited:** Users on the access list see only their own Items.
  - **shared-open:** Users on the access list see all Items.
- **Access list** — The Users with access to a shared List, chosen from the Owner's Friends. It is empty for a private List.
- **Read status** — The Owner's per-Item flag: Read (viewed) or Unread (new).
- **Done status** — The per-Item flag the Owner sets when they have completed whatever the Item implies. Anyone who can see the Item can see it, and only the Owner can change it.
- **Archived** — A per-Item state that hides the Item from the List's default view. The Item stays in the Owner's archive view, and only the Owner ever sees Archived Items.
- **Reaction** — One emoji from the fixed set that a User leaves on an Item they can see.
