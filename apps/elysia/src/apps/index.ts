import { Elysia } from "elysia"

import { akaromiCiphers } from "./akaromi/ciphers/ciphers.ctrl"
import { akaromiEncryption } from "./akaromi/encryption/encryption.ctrl"
import { akaromiVault } from "./akaromi/vault/vault.ctrl"

import { borealisAnime } from "./borealis/anime/anime.ctrl"
import { borealisBooks } from "./borealis/books/books.ctrl"
import { borealisCalendar } from "./borealis/calendar/calendar.ctrl"
import { borealisEntities } from "./borealis/entities/entities.ctrl"
import { borealisGames } from "./borealis/games/games.ctrl"
import { borealisLibrary } from "./borealis/library/library.ctrl"
import { borealisLists } from "./borealis/lists/lists.ctrl"
import { borealisManga } from "./borealis/manga/manga.ctrl"
import { borealisMovies } from "./borealis/movies/movies.ctrl"
import { borealisMusic } from "./borealis/music/music.ctrl"
import { borealisOther } from "./borealis/other/other.ctrl"
import { borealisPlaylists } from "./borealis/playlists/playlists.ctrl"
import { borealisSearch } from "./borealis/search/search.ctrl"
import { borealisFullUpdate } from "./borealis/sync/full-update.ctrl"
import { borealisTv } from "./borealis/tv/tv.ctrl"

import { eleuthiaActivity } from "./eleuthia/activity/activity.ctrl"
import { eleuthiaApiKeys } from "./eleuthia/apikeys/apikeys.ctrl"
import { eleuthiaAuth } from "./eleuthia/auth/auth.ctrl"
import { eleuthiaBackupCodes } from "./eleuthia/backupcodes/backupcodes.ctrl"
import { eleuthiaBookmarks } from "./eleuthia/bookmarks/bookmarks.ctrl"
import { eleuthiaComments } from "./eleuthia/comments/comments.ctrl"
import { eleuthiaConnections } from "./eleuthia/connections/connections.ctrl"
import { eleuthiaEmail2fa } from "./eleuthia/email-2fa/email-2fa.ctrl"
import { eleuthiaFavorites } from "./eleuthia/favorites/favorites.ctrl"
import { eleuthiaFriends } from "./eleuthia/friends/friends.ctrl"
import { eleuthiaNotifications } from "./eleuthia/notifications/notifications.ctrl"
import { eleuthiaOAuthDiscovery } from "./eleuthia/oauth/oauth-discovery.ctrl"
import { eleuthiaOAuth } from "./eleuthia/oauth/oauth.ctrl"
import { eleuthiaOAuthLogin } from "./eleuthia/oauth-login/oauth-login.ctrl"
import { eleuthiaPasskeys } from "./eleuthia/passkeys/passkeys.ctrl"
import { eleuthiaPublic } from "./eleuthia/public/public.ctrl"
import { eleuthiaQc } from "./eleuthia/qc/qc.ctrl"
import { eleuthiaRecommendations } from "./eleuthia/recommendations/recommendations.ctrl"
import { eleuthiaTotp } from "./eleuthia/totp/totp.ctrl"
import { eleuthiaUsers } from "./eleuthia/users/users.ctrl"

import { kiroshiHistory } from "./kiroshi/history/history.ctrl"
import { kiroshiSearch } from "./kiroshi/search/search.ctrl"
import { kiroshiSettings } from "./kiroshi/settings/settings.ctrl"

import { reliquary } from "./reliquary/reliquary.ctrl"

import { servarrController } from "./servarr/core/servarr.ctrl"
import { servarrExtendedRouter } from "./servarr/extended/servarr-extended.ctrl"

import { tesseractController } from "./tesseract/signaling/tesseract.ctrl"

const akaromi = new Elysia({ name: "app:akaromi" }).use(akaromiCiphers).use(akaromiEncryption).use(akaromiVault)

const borealis = new Elysia({ name: "app:borealis" })
  .use(borealisAnime)
  .use(borealisBooks)
  .use(borealisCalendar)
  .use(borealisEntities)
  .use(borealisGames)
  .use(borealisLibrary)
  .use(borealisLists)
  .use(borealisManga)
  .use(borealisMovies)
  .use(borealisMusic)
  .use(borealisOther)
  .use(borealisPlaylists)
  .use(borealisSearch)
  .use(borealisFullUpdate)
  .use(borealisTv)

const eleuthia = new Elysia({ name: "app:eleuthia" })
  .use(eleuthiaActivity)
  .use(eleuthiaApiKeys)
  .use(eleuthiaAuth)
  .use(eleuthiaBackupCodes)
  .use(eleuthiaBookmarks)
  .use(eleuthiaComments)
  .use(eleuthiaConnections)
  .use(eleuthiaEmail2fa)
  .use(eleuthiaFavorites)
  .use(eleuthiaFriends)
  .use(eleuthiaNotifications)
  .use(eleuthiaOAuthDiscovery)
  .use(eleuthiaOAuth)
  .use(eleuthiaOAuthLogin)
  .use(eleuthiaPasskeys)
  .use(eleuthiaPublic)
  .use(eleuthiaQc)
  .use(eleuthiaRecommendations)
  .use(eleuthiaTotp)
  .use(eleuthiaUsers)

const kiroshi = new Elysia({ name: "app:kiroshi" }).use(kiroshiHistory).use(kiroshiSearch).use(kiroshiSettings)

const servarr = new Elysia({ name: "app:servarr" }).use(servarrController).use(servarrExtendedRouter)

export const apps = new Elysia({ name: "apps" }).use(akaromi).use(borealis).use(eleuthia).use(kiroshi).use(reliquary).use(servarr).use(tesseractController)
