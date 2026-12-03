import { HTTP_STATUS } from "../../../constants"
import { Elysia } from "elysia"
import { BorealisSearchModel } from "./search.model"
import { BorealisSearchServ } from "./search.serv"

export const borealisSearch = new Elysia({ prefix: "/borealis" })
  // GET /borealis/search (Search media catalog)
  .get(
    "/search",
    {
      query: BorealisSearchModel.searchQuery,
      detail: {
        summary: "Search media catalog (?q=...&category=...)",
        description:
          "Searches media catalog items across media, anime, manga, movies, tv, music, books, characters, people, studios.",
        tags: ["Borealis - Search"],
      },
      response: {
        [HTTP_STATUS.OK]: BorealisSearchModel.searchResponse,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: BorealisSearchModel.validationError,
      },
    },
    async ({ query }) => {
      return await BorealisSearchServ.search(query)
    }
  )

export default borealisSearch
