# PRD Quality Review — Socialist

## Overall verdict
This is a solid PRD for a hobby project. It has a clear thesis (ease of adding an Item decides adoption), a disciplined Non-Goals list, product-specific NFRs, and mostly testable FRs with real consequences. The main risks are a few stale or contradictory spots left over from earlier drafts (Vision says "saves", the addendum says Home page is parked while FR-37/38 specify it), a few loose "feels quick" or "works correctly" statements, and journeys that cover only the Add Item path. The permission model, which is the most complex part, has no journey. None of this blocks a builder from writing epics.

## Decision-readiness — adequate
Decisions are stated as decisions: Admin-only invites with 7-day expiry (FR-1), 404 for all not-found/not-allowed cases (NFR-2), "Archived Unread still counts" (FR-29), copies per List with no connection (FR-20). Open Questions §9 are real investigations and are tagged `[NOTE FOR PM]` at the right places (FR-4, FR-22, §7.2).

The weakness is that trade-offs are rarely shown. The product carries a fair amount of machinery for 10-20 friends: mutual Friends, three Visibility levels, per-List access lists, reactions, and a configurable home page. The PRD never says what was given up or why shared-limited earns its complexity. §0 defers to the brief for rationale, which is acceptable, but a builder trimming scope has no signal on which features are load-bearing. Open Question 4 ("what comes next?") is answered in the same PRD (§7.2: Telegram bot, Shortcuts, bookmarklet), so it is a pointer, not an open question.

### Findings
- **medium** No priority signal among features (§4, §7.1) — §1 says ease of adding is "the top priority", but §7.1 lists all eight feature groups as equal in-scope. Reactions, Home page choice and shared-limited Visibility look like candidates to cut or sequence, and the PRD does not say. *Fix:* add a short "build first / can slip" note in §7.1 (for example core: invites, Lists, Add Item, share target; deferrable: reactions, home page).
- **low** Open Question 4 is not open (§9.4 vs §7.2) — the next step is already named in §7.2. *Fix:* fold into §7.2 or restate as a trigger ("if iPhone friends skip adding, build the bot").

## Substance over theater — strong
There is no persona theater. The JTBD are four short lines and each maps to features. NFRs are product-specific: a 1 vCPU / 1.5 GB container, 30-day sliding session, salted slow hashes, SSRF containment. The Vision is somewhat generic ("one home that is easy to find and easy to clear"), but the "it only matters if the friends actually use it" priority is a real, decision-driving stance. Innovation theater is absent.

### Findings
- **low** Vision contradicts a Non-Goal (§1 "saves what matters" vs §6 "No save/bookmark") — a reader skimming the Vision will expect a save feature. Read/Done/Archived may be what is meant. *Fix:* reword to "marks what's done, and clears the rest".
- **low** NFR-7 "time and size limits" has no numbers (§5.1). Acceptable at this stage since architecture sets them, but say so or give an order of magnitude (for example 5 s, 5 MB).

## Strategic coherence — adequate
The thesis is clear and the features follow it: Add Item flow, share target, auto-filled titles and previews all serve "easy to add". The scope kind is experience/convenience and is consistent with the Non-Goals. SM-C1 is a good counter-metric. The weak point is the success metrics. "Most of the friends", "feels quick", and "a few taps with no friction" (SM-1, SM-3) have no thresholds, and §8 admits measurement is informal. That fits a hobby project, but "most" and "a few" leave the builder unable to say when v1 has worked. The iPhone gap is acknowledged honestly (UJ-2 resolution, §7.2), which is a point in the PRD's favor.

### Findings
- **medium** Metrics lack any bar (§8 SM-1, SM-3) — "most of the friends", "a few taps". *Fix:* pick a number, for example "at least 70% of invitees have added an Item within 30 days" and "Android share-menu add takes at most 4 taps after the share".
- **low** SM-3 validates FR-31/32/35 but the iPhone path (UJ-2) is the one most likely to fail it, and no metric or trigger is tied to it. *Fix:* add a trigger, for example "if fewer than half of iPhone friends have added an Item, build the Telegram bot".

## Done-ness clarity — adequate
Most FRs carry a testable Consequences block, and many are very precise (FR-3 username rules and password length, FR-12 backstop, FR-19 per-Visibility views, FR-26 initial Read states). Gaps are concentrated in a few spots.

### Findings
- **medium** Vague or untestable phrasing (§4.1, §4.6, §4.7) — FR-4 "slowed down or blocked so that passwords cannot be guessed quickly" (deferred by NOTE, but no floor is given); FR-31 "can be used one-handed on a phone"; FR-36 "works correctly" in six browser/platform combinations. *Fix:* for FR-4, give a floor ("after 5 failures in 10 minutes for a username/IP, further attempts are refused for N minutes"). For FR-31, state a testable condition (primary controls reachable in the lower half of a 360 px-wide viewport, or "no horizontal scroll"). For FR-36, define "correctly" as sign-in, add Item and view List working.
- **medium** FR-18 leaves a state transition undefined (§4.3) — it specifies private to shared (empty list) and shared to private (cleared), but not shared-limited to shared-open or the reverse. The access list is presumably kept, and the result changes what Contributors see immediately. *Fix:* add a consequence: "switching between shared levels keeps the access list."
- **low** FR-9 "shows a badge while there are new incoming requests" — "new" is undefined (unseen? pending?). *Fix:* say "while any incoming request is pending".
- **low** FR-13 does not say what happens to the deleted User's reactions, or to their access-list entries on others' Lists. NFR-1's backstop probably covers access, but reactions are unspecified. *Fix:* add one consequence line.
- **low** FR-27, FR-28 and FR-15 have no Consequences. They are simple enough, but FR-28's menu options conditional on state could take a one-line check.
- **low** FR-2: "status" of Invite links is listed, but used links are auto-deleted and expired ones are not described as either shown or removed. *Fix:* state which statuses can appear (active, expired).

## Scope honesty — strong
§6 is specific and does real work (no read-only access, no self-service reset or account deletion, no notifications, no offline). `[NOTE FOR PM]` callouts sit at real tensions. Inline "Out of Scope" lines on FR-6, FR-33 and FR-36 are useful. The Assumptions Index is empty with an explicit statement, which is honest, though several parameters (7-day expiry, 10-char password, 30-day session) read as inferences and could have been tagged if not confirmed. Open-item density (4 questions, 3 NOTEs) is right for stakes.

### Findings
- **low** Stale addendum entry (addendum "Parked for later: Home page ... to be specced as its own feature") contradicts PRD §4.8 FR-37/38 and §7.1, which specify and include it. A downstream reader could treat Home page as deferred. *Fix:* delete the addendum entry.

## Downstream usability — adequate
The Glossary is good and the PRD says terms are used verbatim. IDs are unique and contiguous, and cross-references resolve. Features and FRs can be lifted as epics and stories nearly directly. Gaps: terms used constantly but not defined, and journeys that do not cover the permission model, which is where the stories will be hardest.

### Findings
- **medium** No journey for the sharing/permission model or first run (§2.3) — both UJs are the same sender doing the same action on two platforms. Nothing walks invite sign-up to first List, friend request to accepted, sharing a List and choosing Visibility, or Bob's triage. UJ-1 also quietly assumes that Alice and Bob are Friends, that Alice is on Bob's access list, and that Bob's List has a Visibility that lets Alice see her own Item ("Alice's List view shows her Item"). None of that is set up in the entry state. *Fix:* add one UJ for Bob (or a new friend) covering invite, friend request, sharing his List as shared-limited, then triage; state the preconditions in UJ-1's entry state.
- **low** Undefined terms used as nouns — *User* (capitalized throughout, not in Glossary), *access list* (used in the Visibility definition and in FRs), *lists index*, *Add Item* (action/form), *Unread indicator*, *Home page*. *Fix:* add *User* and *access list* at minimum.
- **low** UJ-2 largely duplicates UJ-1 (same protagonist, same destination). It is justified by being the iPhone fallback, but its value would be higher if folded into UJ-1 as a variant, freeing a slot for the missing journey.

## Shape fit — adequate
Consumer-style app with a small trusted group; hobby rigor level is right and the PRD is not over-formalized (no persona sprawl, no compliance scaffolding). Two UJs with named protagonists (Alice, Bob) are appropriate, but they cover only one of the product's flows (see above). The PRD does not read as a backlog dressed up as a PRD.

### Findings
- None beyond the UJ coverage finding above.

## Mechanical notes
- **ID continuity:** FR-1 through FR-38, NFR-1 through NFR-11, SM-1 through SM-3 plus SM-C1, UJ-1 and UJ-2. No gaps or duplicates. FR-13 (Admin deletes a User) sits in §4.1 between FR-6 and the §4.2 block, so numbering is out of document order. Harmless, but it will look odd in story generation.
- **Cross-references:** All resolve (UJ-2 edge to FR-21; NFR-2 to FR-3/7/19; FR-35 to FR-32; FR-10 from FR-8; SM validates-lists).
- **Glossary drift:** "Friends" is used for both the relationship and the Users ("remove the Friend", "Friends page"). It reads fine. "archived items button" and "archive view" are lowercase against the glossary term Archived. The terms Contributor and shared-limited/shared-open are used consistently.
- **Assumptions Index:** Empty by statement; no inline `[ASSUMPTION]` tags found. Round trip is consistent.
- **UJ protagonists:** Alice and Bob are named with context inline. Good.
- **Frontmatter and sections:** `status: draft`; all sections needed for the stakes are present. §4.6's FR-31/32/33 overlap with FR-20 (Add Item); they are pointed to each other, which is fine.
- **Duplication:** NFR-2, NFR-3, NFR-7 restate FR-3/7/19, FR-4 and FR-22. Cross-references are given, but if one side changes the other will drift. Low risk at this size.
