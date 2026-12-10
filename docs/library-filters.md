# Library filtering and ordering

The library combines its existing title/artist/lyrics search and All/Favorites/Recent chips with original tonic and major/minor filters. Temporary viewer and setlist keys are excluded. Enharmonic spellings are grouped by pitch class, including boundary spellings such as B-sharp/C.

A themed, scrollable options modal stages changes until Apply. Cancel and Android Back discard the draft; reset restores all keys/modes and Spanish A–Z sorting. Active options and the result count appear above the list. Clear filters also clears the search and category. Changing queries cancels deletion selection, and existing asynchronous request cancellation prevents stale results from replacing the latest query.

Filters are parameterized SQLite predicates combined with the existing FTS query. Date ordering is descending with stable ID ties, and unopened songs sort after opened songs. Spanish title ordering uses a cached Intl.Collator with accent-insensitive and numeric comparisons; ties use the ID. Existing repository consumers retain their prior ordering unless explicitly requesting a sort. No schema migration or song mutation is required.

Options remain local to the mounted library screen. Selecting Recent switches ordering to last opened; users can then choose a different order. The author filter is deferred until useful artist metadata is available.

Validation: TypeScript compilation, ESLint, the full test suite, and focused tests for enharmonic matches, Spanish/numeric title order and input immutability. Native device interaction remains to be checked on the user's tablet.
