# Accepted limitations

What the project knowingly does not do. **Open** entries are in scope; **Accepted** entries are not
unless a request says so (`CLAUDE.md` §1). Each carries the trigger that would reopen it. A fixed
limitation leaves this file; any constraint that outlives it moves into `decisions.md`.

---

## Open

Nothing is open.

---

## Accepted

### Leaving the role page drops its unsaved changes without asking

The editor says "Unsaved changes" and offers Discard, but a link or the browser's back button
leaves at once. _Reopen if a role is edited in long sittings, or a lost edit is reported: guard
the route while the form differs from what was saved._

### The record opens in a modal side sheet, where the reference draws a non-modal panel

`BaseModal`'s `drawer`: scrim, `inert`, focus return, Escape owned by the dialog. Non-modal would
rewrite all four contracts and the record-dialog e2e suite for a restyle. _Reopen if moving between
records with the panel open becomes a need._

### A table's URL carries no slug, only its number

A slug would put a user-authored name into the pathname, which the error log records under a
structural redaction contract. `parseTableAddress` already ignores a `-…` suffix, so adding one
later is cheap. _Reopen if a URL ever becomes visible outside the app._

### A public number is database-local

Numbers collide across databases; cuids do not. _Reopen if import/export, cross-environment seeding
or any multi-database feature ships._

### A URL discloses roughly how much a user has

`/w/…/tables/12` and `#4821` reveal counts; a shared screenshot reveals them outside the workspace
too. A member who reads only their own records is shown no table count, yet their records'
numbers still bound how many others hold. _Reopen if a table or record is ever shared beyond its
workspace, or if that bound must be hidden from a scoped member._

### Marking a field required and narrowing a role's access can cross

Each side checks the other (`FieldService.updateField`, `RoleService.updateRole`), but in
separate transactions with nothing locked between them, so two admins doing both at once can land
a required field a creating role cannot fill. _Reopen if role access is edited often enough for
it to happen: lock the table's row in both writes._

### A role write is weighed against the writer's role as read, not as written

Every role, member, invitation and table-access write guards the version of the role it changes,
never the writer's own: narrowed by the owner in the instant between check and write, a manager's
save still lands within what they held a moment before. _Reopen if a role write ever outlives a
request — a queue, a batch: repeat the writer's role version in the transaction too._

### A role that manages tables keeps rows that take effect only once it stops

While a role holds `TABLES_MANAGE` it reads every table and edits every field, so its table rows'
read and its field rows change nothing; they are kept, and come back into force the moment the
permission is removed — a hidden field hidden again, a table without a row closed. The role editor
shows the new state as soon as the box is unticked, before saving (`decisions.md` → _A role reaches
a table only through its row there_). _Reopen if schema visibility is ever split from record reads,
which removes the case._

### Every decision about a role reads the whole schema

`loadAccessGround` reads every table with its fields for each role list a manager sees, each role
change, assignment, invitation and accept; `listRoles` then compares every role over all of it.
Instant at tens of tables, a large read and roles × fields comparisons at hundreds. _Reopen when a
workspace passes ~100 tables: read only the tables the compared roles hold rows for._

### A link to a table read only in part shows record numbers, not labels

Where a role reads only its own records of a link's target, every link in the source table shows
`#number`, the role's own records included: a label of another's record, or the order the label
sort would put them in, would show what the role cannot read. _Reopen if own-record labels are
wanted: the label lookup, the picker and the sort join would each take the caller's scope._

### A record without an author belongs to no one

`Record.createdById` is set null when its author's account goes, and an `OWN` scope then reaches
the record for nobody; only a member reading all of the table sees it. _Reopen if accounts can be
deleted in the app, or if records gain a transferable owner._

### Four lines of `architecture.md` §11 are approximated, not proven

A hydration warning (production silences it; the specs assert the SSR HTML and a clean console
instead), a clipped focus ring (asserted structurally), held Backspace (pressed repeatedly instead),
a multi-value cell's ellipsis (paint only). _Revisit if one of the four regresses unnoticed, or a
tool can assert it directly._

### Nitro's own routing is exercised by no test

Integration invokes handlers directly, so path mapping, method suffixes and param extraction are
trusted; Playwright drives them from outside. _Revisit only if a routing bug reaches production._

### A field named entirely in non-ASCII gets the key `field`

`slugify` keeps `^[a-z0-9_]+$`, which is also what guarantees no user key shadows a camelCase record
column. Unicode keys would put percent-encoded names in filter URLs. The field's **name** is
untouched. _Revisit if non-ASCII names become the common case._

### 36px targets are below the Apple HIG / Material touch figure on touch devices

Clears SC 2.5.8 (AA); SC 2.5.5 (AAA) is given up rather than maintain a second target geometry
under `pointer: coarse` — that query changes only typed text (`--font-size-control`, against iOS
focus zoom). _Revisit if touch becomes primary._

### A date field uses the browser's own picker

`BaseMonthGrid` already gives a keyboard month grid, but the reference's panel would add a popover,
two-way sync with the typed text and a range state — for a look the native control already offers.
_Reopen when a date field needs a blocked day or a range drawn as one span._

### A month field is a text box in Firefox and Safari

`type="month"` has no picker there; the box takes `YYYY-MM`, which the control's adapter reads like
the picker's value, and anything else is reported by the schema. _Reopen if a month field draws a
report from those browsers._

### A date and time carries no time zone

`14:30` is the same digits for every reader; two people in different zones planning one meeting
must agree which zone it means. _Reopen if a workspace spans zones and a field must be an instant;
it needs a stored zone or UTC plus the reader's zone._

### A checkbox that can be left unset filters by Yes or No only

The filter has no _Not set_ segment, so an unanswered record is reachable only unfiltered. _Reopen
when a filter for blanks lands for every type, not for this one alone._

### A multi-line text cannot go back to one line

Values past the single-line limit would stop passing the schema on their next edit, so the switch
is refused (400) and the checkbox locks once saved. _Reopen if the way back is asked for; it needs a
check of the stored lengths first._

### A phone number is checked for its shape only

Digits, a leading `+`, spaces and `()-.`, 5 to 20 digits; no numbering plan, so a well-formed
number that cannot exist is stored. _Reopen if numbers must be dialable or compared, which needs
libphonenumber and a stored E.164 form._

### A web address must be typed with its scheme

`acme.com` is refused rather than completed to `https://acme.com`: a form control rewriting the
value under the caret would move it, and the record form has no step between typing and saving.
_Reopen if the refusal is reported as friction; completing it on blur is the likely shape._

### A rating's highest score cannot be lowered

A stored score above the new highest would stop passing the schema on its next edit, so the field
form offers only the stored highest and up, and the server refuses a lower one (400). _Reopen if
lowering is asked for; it needs a check of the stored scores first._

### A JSON field is text to every query

Filter and search match its characters; nothing reads a path inside the document, and a value is
reformatted only when entered through the form — and its length limit counts the indented
text, so a document near the limit can pass it typed compact and fail it once indented. _Reopen if records must be filtered by a key,
which needs JSONB storage and a type of its own._

### A barcode can only change format to a QR code

Every value fits a QR code; one format's value can fail another's check, so any other change is
refused (400) and the form offers only the stored format and QR. _Reopen if the switch is asked
for; it needs a check of the stored values first._

### A member picker offers only current members

A member who left stays on the records that name them and keeps their name there, but cannot be
chosen again — nor filtered for in an author field, whose filter is the same picker. _Reopen if
former members must be findable; it needs a lookup of every user the table's records name._

### Uploaded files live on one server's disk, with no quota

The local driver suits a single process: a second server would not see the first one's files,
and nothing caps a workspace's total. _Reopen for more than one server — an S3-compatible driver
behind the same `IFileStorage` — or when storage use needs a limit._

### An image is shown at its original size, scaled down

No preview is generated, so a table of large photos loads every original. _Reopen if image-heavy
tables are slow; it needs stored thumbnails._

### Opening someone else's file scans its table's records

Whether a record the reader may see holds the file is a `@>` test with no index behind it, as is
the reaper's check for an aged file; an uploader's own file skips it. _Reopen if file downloads
are slow on large tables; it needs a GIN index over `data`, weighed against every write's cost._

### A file attached as the reaper runs can be taken from under the save

A save checks that a newly attached file is the caller's upload, then writes the record; a file
uploaded more than a day earlier and reaped between the two leaves the record naming a file that
is gone (shown as unknown). The window is one statement long, and only for a file left unattached
that long. _Reopen if it is seen; it needs the check and the write in one transaction holding the
file rows._

### A file field cannot be filtered or searched

It stores ids; nothing reads a file's name or content for a query. It sorts by the first file's
name. _Reopen if finding records by an attachment is asked for._

### Sorting a text orders by its first 255 characters

The sort index is a B-tree over that prefix, the most a B-tree row holds; two texts alike for that
long fall back to the newest-first tie-break. _Revisit only if such texts become common._

### A select no longer opens the OS-native picker on touch

The price of a listbox that colours, searches and loads asynchronously; a searchable one also raises
the soft keyboard, bounded by `shouldSearch()`. _Revisit if touch becomes primary._

### In `multiple`, the closed control names only the first value

`Enterprise +2`. Filters restate the rest in `RecordsFilterSummary`; the **record form** does not. A
chip row below the control is the cheap fix. _Reopen if record forms with multi-value fields draw a
report._

### A multi-value filter can only mean _any of_, never _all of_

There are no operators. _Revisit only alongside operators as a whole._

### A legacy field keyed like a reserved param cannot be filtered

Only `page`, `pageSize`, `sort`, `dir`, `search`, `detail`, and only fields created before
`createField` refused them. It still renders and sorts. A migration would rewrite every record and
shared link. _Revisit only if a user reports one._

### Deleting a target record leaves a dangling id

It reads "Unknown record"; blocking would scan every table's JSONB on every delete. Deleting a
target **table** is a 409. _Revisit only with a real referential design._

### Renaming a SELECT choice orphans the records holding the old text

They keep their text and render as a neutral badge (`decisions.md` → _A choice's identity is its own
text_). _Reopen if renaming a choice is asked for as a feature — the fix is a rename that rewrites
stored values, not an option id._

### A field nobody opts in is unindexed, and some relation work never is

Sorting or filtering an un-opted field scans (~100–270 ms over 800k rows). Relation option search
always scans its target, bounded by `LIMIT`. A RELATION's **ordering** has no index (the value is in
another row); the join through the filter index closes most of the gap (~171 ms vs 104 ms for plain
text). _Revisit only if that gap matters; a denormalised label is the only remaining fix._

### Deep paging walks every row it skips

`OFFSET` cost, which no index removes. Keyset pagination would change `page`, a closed URL param.
_Revisit only alongside another records-URL change._

### `pg_stat_statements` is not enabled, and that is time-sensitive

It needs `shared_preload_libraries`, so a compose change and a restart, and proves little on a dev
container. It cannot report on any period before it was enabled. _Turn it on with the first real
deployment, not after the first complaint._

### An index that fails to build says so only in the error log

The build is not awaited, so the toggle reports success and the index is simply absent until the
next start-up, whose reconcile rebuilds it. _Revisit with the error-log sink._

### A column layout written from two tabs keeps the last write

Each tab sends the whole layout, and nothing compares versions, so a change made in one tab is lost
when the other writes. Only the person themself can collide. _Revisit if layouts become shared._

### A view setting written from two tabs keeps the last write

As with the column layout, each tab sends the whole view settings, so a field chosen in one tab is
lost when the other writes. _Revisit if view settings become shared._

### A column is as wide on a phone as on a desktop

One layout per member and table, not per device: a column sized for a wide screen keeps its width
on a narrow one, where the table scrolls sideways anyway. _Revisit if asked for per-device layouts._

### The compact view is remembered by the browser, not the person

A cookie, so a person who chose it on a laptop opens their phone full-size, and it applies to every
table at once. _Revisit if asked for it per table or across devices._

### The pager's count stops at 1000; only the footer's is exact

An exact count is `O(rows)` on every list. The pager reads `1–50 of 1000+`; Next still works
(`decisions.md` → _The count is bounded, and Next does not read the page count_). The footer, shown
once a field has an aggregate, already reads every matching row, so its `N records` is exact and
may stand beside `1000+`. _Revisit only if the pager should take the footer's count._

### The footer reads every matching row, with no time limit

While a field shows an aggregate, every change of view and every write runs `O(rows)` over the
matching records; on a large table filtered by an un-indexed field it is as slow as that scan, and
no `statement_timeout` bounds it. _Revisit with the first table where it shows: a timeout and a
"too many records to calculate" state are the fix, never a capped sum._

### A board reads every matching row

The window that picks each column's first cards counts the whole column, so every board read is
`O(rows)` over the matching records, as the footer is, and no
`statement_timeout` bounds it. A calendar reads only the rows dated in its six weeks, besides its
two capped counts. _Revisit with the footer, on the first table where it shows._

### A board's «Load more» pages by offset

The next cards of a column start after the ones it read — a card moved in on this board is not
counted, since the sort may put it further on. A card read there that moves out while a page loads has the page
asked again. A write by someone else meanwhile still shifts the
column, so a card may be skipped; one shown twice is dropped by `id`. A reload shows every card.
_Revisit if shared boards edited at once become common: a keyset cursor on the sort is the fix._

### A card cannot be ordered by hand

Cards follow the view's sort, and a moved card heads its new column only until the board is read
again. A manual order needs a stored rank per record and grouping field. _Revisit if asked._

### A card shows at most six chosen fields, ordered by buttons only

A member picks up to `BOARD_CARD_FIELDS_MAX` fields for under a card's title and orders them with
Move up and Move down; no field is dragged into place. _Revisit if asked._

### A card cannot be dragged by touch

Touch moves a card through Move to… only (`decisions.md` → _A card is dragged by mouse or pen
only_). _Revisit if touch becomes primary._

### The calendar shows a month only

No week or day view, and no time grid: a date and time is placed on its day, ordered by its time.
_Revisit if asked — proposed to `docs/design/` first._

### A checkbox has no footer calculation

Filled and Empty would count every box, since an unticked one is `false`, not blank; a count of
ticked boxes is not among the reference's footer functions. _Revisit if asked — as a new aggregate,
proposed to `docs/design/` first._

### A disabled `BaseButton` with `to` renders `<button disabled>`

It announces as a dimmed button rather than a dimmed link (`decisions.md` → _`BaseButton` renders
the element its role implies_). _Revisit if a disabled link must announce as a link._

### A truncated table cell offers no way to read the full value

Except a relation, via its dialog. Rows have a fixed height, so a multi-value cell shows one line
too: values past the cap give way to an ellipsis, as long TEXT does. The rendered text comes from the cell component, so a tooltip
needs either a fifth registry or a `scrollWidth` + `ResizeObserver` pass per fetch; View is one
click away. _Revisit if something else earns the table a measurement pass._

### The unsorted sort icon is ~1.70:1

Under SC 1.4.11's 3:1, at `opacity: 0.35`; a compliant `0.7` read as clutter. Nothing depends on
seeing it: the header text names the column, the button has a focus ring, and `aria-sort` carries
the state. _Raise it only on a real report._

### A badge's fill is ~1.05:1 against a hovered row

The dot (≥3.1:1) and the word survive; raising fills would break their 4.5:1 text pairings. _Revisit only if the badge palette is retuned._

### The role, invitation and field caps are counted, not locked

Two creates racing past the count can leave a workspace one over `MAX_WORKSPACE_ROLES` or
`MAX_PENDING_INVITATIONS`, or a table one over `MAX_TABLE_FIELDS`. Each cap bounds a list a page renders, which one extra row does not
break. _Reopen if a cap ever guards a cost rather than a list._

### The error log is a local file, and the rate limits are per process

More than one instance needs a real sink, and the in-memory rate limits (client errors,
invitations, sign-in, registration) split per instance. They key on the socket address, so behind a
reverse proxy every caller shares one allowance — 100 sign-ins and 30 registrations per window for
the whole site. The per-email sign-in limit lets anyone hold an account's sign-in shut for 15
minutes. _Revisit before any real deployment: a shared store, and a trusted-proxy setting._

### An invitation goes to whoever registers its address first

No address is verified, so anyone can register an invited email nobody has claimed yet and accept
the invitation. _Reopen with the first real deployment: email verification closes it._

### Deleting a workspace is one cascading statement

Its tables, fields and records go in one `DELETE`, which holds its locks for as long as the cascade
runs — instant now, minutes on a workspace of millions of records. _Reopen when a workspace passes a
million records: delete in batches, or mark and reap._

### Deleting a field rewrites its table's rows in the request

The field's values are cleared in the delete's transaction, which holds row locks on every record
that stored one — instant now, minutes on a table of millions. _Reopen with the workspace cascade
above: clear in batches, keeping the key reserved until done._

### Security headers stop short of a script policy and HSTS

The CSP carries only `frame-ancestors`, `base-uri`, `object-src` and `form-action`: a `script-src`
would need per-request nonces for Nuxt's inline payload. HSTS is left to whatever terminates TLS.
_Reopen with the first real deployment._

### Members and tables are listed whole

`listMembers` and `listTables` return every row, unpaged and uncapped, where roles and pending
invitations have caps. Both are bounded in practice by a team's size and a workspace's schema, and
the sidebar and the members page render them all anyway. _Reopen when a workspace passes a few
hundred members or tables: page the members list, cap tables as roles are capped._

### `Table.updatedAt` and `Workspace.updatedAt` move with their counters

Allocating a record or table number, and keeping `Table.recordCount`, are Prisma updates, so
`@updatedAt` stamps the parent each time: the column reads as "last record or table created", not
"last renamed". Neither is shown anywhere. _Reopen before either is displayed: move the counters
to raw increments that leave `updatedAt` alone._

### One SSR render re-reads the user and the membership per internal fetch

Each `useRequestFetch` during SSR is a full request: the auth middleware reads the user again and
every workspace route runs `requireMembership` again — a records page costs several identical
lookups, each an indexed single-row read. _Reopen if those reads show up in a profile: memoise them
on the originating request's `event.context`._

### Registration keeps an email's case

`User.email` is stored as typed, so `Ada@x.com` and `ada@x.com` are two accounts. Invitations are
stored lowercased and matched against the lowercased account email, so either account receives an
invitation sent to either spelling. Normalising sign-up would change who can sign in with what.
_Reopen with email verification, or on the first duplicate-account report._
