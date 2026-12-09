# constants.ts

- **Source**: [`apps/borealis/constants.ts`](../../../../../../apps/elysia/src/apps/borealis/constants.ts)
- **Layer / Role**: Module / Helper

## Exported Types, Methods & Algorithms

### `const BOREALIS_TIME` (L3)

### `const BOREALIS_MATH` (L16)

### `const BOREALIS_LIMITS` (L23)

### `const BOREALIS_SIMILARITY` (L40)

### `const BOREALIS_PROVIDERS` (L46)

### `const BOREALIS_END_OF_DAY` (L60)

### `const IGDB_STATUS` (L67)

### `const TVDB_TYPE` (L76)

### `const BOREALIS_SYNC` (L82)

### `const BOREALIS_LIST_STATS` (L87)

### `const DAYS_OF_WEEK_ORDER` (L131)

### `const BOREALIS_USER_STATS` (L133)

## Dependencies & Call Graph

### Internal Modules (Calls / Imports)
- _None_

### External / Workspace Packages
- _None_

### Called By / Imported By
- [apps/borealis/_shared/base-media.serv.ts](./_shared/base-media.serv.md) ([[apps/borealis/_shared/base-media.serv]]) — `PAGINATION`, `BOREALIS_LIMITS`
- [apps/borealis/_shared/base-provider.ts](./_shared/base-provider.md) ([[apps/borealis/_shared/base-provider]]) — `BOREALIS_PROVIDERS`
- [apps/borealis/_shared/freshness.ts](./_shared/freshness.md) ([[apps/borealis/_shared/freshness]]) — `BOREALIS_TIME`, `TIME`
- [apps/borealis/_shared/media-overview.helper.ts](./_shared/media-overview.helper.md) ([[apps/borealis/_shared/media-overview.helper]]) — `BOREALIS_LIMITS`
- [apps/borealis/_shared/media-stats.serv.ts](./_shared/media-stats.serv.md) ([[apps/borealis/_shared/media-stats.serv]]) — `MATH`, `BOREALIS_MATH`
- [apps/borealis/anime/anime.serv.ts](./anime/anime.serv.md) ([[apps/borealis/anime/anime.serv]]) — `PAGINATION`, `BOREALIS_LIMITS`, `BOREALIS_SIMILARITY`, `CACHE_TTL`
- [apps/borealis/books/books.serv.ts](./books/books.serv.md) ([[apps/borealis/books/books.serv]]) — `PAGINATION`, `BOREALIS_LIMITS`, `CACHE_TTL`
- [apps/borealis/calendar/calendar.serv.ts](./calendar/calendar.serv.md) ([[apps/borealis/calendar/calendar.serv]]) — `BOREALIS_LIMITS`, `BOREALIS_END_OF_DAY`
- [apps/borealis/entities/entities.serv.ts](./entities/entities.serv.md) ([[apps/borealis/entities/entities.serv]]) — `PAGINATION`, `BOREALIS_LIMITS`, `CACHE_TTL`
- [apps/borealis/games/games.serv.ts](./games/games.serv.md) ([[apps/borealis/games/games.serv]]) — `PAGINATION`, `BOREALIS_LIMITS`, `BOREALIS_SIMILARITY`, `CACHE_TTL`
- [apps/borealis/lists/lists.serv.ts](./lists/lists.serv.md) ([[apps/borealis/lists/lists.serv]]) — `MATH`, `BOREALIS_MATH`, `BOREALIS_LIST_STATS`, `BOREALIS_END_OF_DAY`, `BOREALIS_LIMITS`, `BOREALIS_PROVIDERS`, `BOREALIS_TIME`, `TIME`
- [apps/borealis/lists/user-stats.serv.ts](./lists/user-stats.serv.md) ([[apps/borealis/lists/user-stats.serv]]) — `BOREALIS_LIMITS`, `BOREALIS_LIST_STATS`, `BOREALIS_MATH`, `BOREALIS_TIME`, `BOREALIS_USER_STATS`, `DAYS_OF_WEEK_ORDER`
- [apps/borealis/manga/manga.serv.ts](./manga/manga.serv.md) ([[apps/borealis/manga/manga.serv]]) — `PAGINATION`, `BOREALIS_LIMITS`, `BOREALIS_SIMILARITY`, `CACHE_TTL`
- [apps/borealis/movies/movies.serv.ts](./movies/movies.serv.md) ([[apps/borealis/movies/movies.serv]]) — `PAGINATION`, `BOREALIS_LIMITS`, `BOREALIS_SIMILARITY`, `CACHE_TTL`
- [apps/borealis/music/music.serv.ts](./music/music.serv.md) ([[apps/borealis/music/music.serv]]) — `PAGINATION`, `BOREALIS_LIMITS`, `BOREALIS_SIMILARITY`, `CACHE_TTL`
- [apps/borealis/other/other.ctrl.ts](./other/other.ctrl.md) ([[apps/borealis/other/other.ctrl]]) — `BOREALIS_LIMITS`
- [apps/borealis/other/other.serv.ts](./other/other.serv.md) ([[apps/borealis/other/other.serv]]) — `PAGINATION`, `BOREALIS_LIMITS`, `CACHE_TTL`, `BOREALIS_MATH`, `BOREALIS_TIME`
- [apps/borealis/playlists/playlists.serv.ts](./playlists/playlists.serv.md) ([[apps/borealis/playlists/playlists.serv]]) — `PAGINATION`, `BOREALIS_LIMITS`
- [apps/borealis/providers/anilist.provider.ts](./providers/anilist.provider.md) ([[apps/borealis/providers/anilist.provider]]) — `BOREALIS_PROVIDERS`, `TIME`, `BOREALIS_LIMITS`
- [apps/borealis/providers/deezer.provider.ts](./providers/deezer.provider.md) ([[apps/borealis/providers/deezer.provider]]) — `BOREALIS_LIMITS`, `BOREALIS_PROVIDERS`
- [apps/borealis/providers/google-books.provider.ts](./providers/google-books.provider.md) ([[apps/borealis/providers/google-books.provider]]) — `BOREALIS_LIMITS`, `BOREALIS_PROVIDERS`, `TIME`
- [apps/borealis/providers/igdb.provider.ts](./providers/igdb.provider.md) ([[apps/borealis/providers/igdb.provider]]) — `BOREALIS_LIMITS`, `BOREALIS_PROVIDERS`, `TIME`, `CACHE_TTL`
- [apps/borealis/providers/tvdb.provider.ts](./providers/tvdb.provider.md) ([[apps/borealis/providers/tvdb.provider]]) — `BOREALIS_LIMITS`, `TIME`, `BOREALIS_PROVIDERS`
- [apps/borealis/search/external-search.serv.ts](./search/external-search.serv.md) ([[apps/borealis/search/external-search.serv]]) — `PAGINATION`
- [apps/borealis/search/search.serv.ts](./search/search.serv.md) ([[apps/borealis/search/search.serv]]) — `PAGINATION`, `BOREALIS_LIMITS`
- [apps/borealis/sync/full-update.serv.ts](./sync/full-update.serv.md) ([[apps/borealis/sync/full-update.serv]]) — `TIME`, `MATH`, `BOREALIS_MATH`
- [apps/borealis/sync/media-entity.syncer.ts](./sync/media-entity.syncer.md) ([[apps/borealis/sync/media-entity.syncer]]) — `IGDB_STATUS`, `TVDB_TYPE`, `BOREALIS_SYNC`, `TIME`, `BOREALIS_MATH`
- [apps/borealis/sync/media-preview.syncer.ts](./sync/media-preview.syncer.md) ([[apps/borealis/sync/media-preview.syncer]]) — `BOREALIS_LIMITS`, `TIME`, `MATH`
- [apps/borealis/sync/media.queue.ts](./sync/media.queue.md) ([[apps/borealis/sync/media.queue]]) — `BOREALIS_LIMITS`, `TIME`
- [apps/borealis/sync/media.wrk.ts](./sync/media.wrk.md) ([[apps/borealis/sync/media.wrk]]) — `TIME`
- [apps/borealis/tv/tv.serv.ts](./tv/tv.serv.md) ([[apps/borealis/tv/tv.serv]]) — `PAGINATION`, `BOREALIS_LIMITS`, `BOREALIS_SIMILARITY`, `CACHE_TTL`
