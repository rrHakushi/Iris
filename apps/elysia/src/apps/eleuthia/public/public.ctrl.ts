import { HTTP_STATUS } from "../../../constants"
import { Elysia } from "elysia"
import { PublicAssetsModel } from "./public.model"
import { PublicAssetsServ } from "./public.serv"

export const eleuthiaPublic = new Elysia()
  // --- 1. GET /public/* (Serve static / public uploaded files) ---
  .get(
    "/public/*",
    {
      params: PublicAssetsModel.wildcardParam,
      detail: {
        summary: "Serve static / public uploaded files",
        tags: ["Public Assets"],
      },
      response: {
        [HTTP_STATUS.BAD_REQUEST]: PublicAssetsModel.badRequestError,
        [HTTP_STATUS.NOT_FOUND]: PublicAssetsModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: PublicAssetsModel.validationError,
      },
    },
    async ({ params }) => {
      const wildcardKey = params["*"]
      return await PublicAssetsServ.serveAsset(wildcardKey)
    }
  )

  // --- 2. GET /eleuthia/public/* (Serve static / public uploaded files - Eleuthia namespace alias) ---
  .get(
    "/eleuthia/public/*",
    {
      params: PublicAssetsModel.wildcardParam,
      detail: {
        summary:
          "Serve static / public uploaded files (Eleuthia namespace alias)",
        tags: ["Public Assets"],
      },
      response: {
        [HTTP_STATUS.BAD_REQUEST]: PublicAssetsModel.badRequestError,
        [HTTP_STATUS.NOT_FOUND]: PublicAssetsModel.notFoundError,
        [HTTP_STATUS.UNPROCESSABLE_ENTITY]: PublicAssetsModel.validationError,
      },
    },
    async ({ params }) => {
      const wildcardKey = params["*"]
      return await PublicAssetsServ.serveAsset(wildcardKey)
    }
  )

export default eleuthiaPublic
