import { ElysiaError, t } from "elysia"
import { HTTP_STATUS } from "../../constants"
import type { UnwrapSchema } from "elysia"

/**
 * RFC 9457 Problem Details Response Schema for OpenAPI & Eden Treaty
 */
export const ProblemDetailsSchema = t.Object({
  type: t.String({
    description: "URI reference or slug identifying the problem type",
  }),
  title: t.String({
    description: "Short human-readable summary of the problem",
  }),
  status: t.Number({ description: "HTTP status code" }),
  detail: t.Optional(
    t.String({
      description: "Human-readable explanation specific to this occurrence",
    })
  ),
  instance: t.Optional(
    t.String({
      description: "URI reference identifying the specific occurrence",
    })
  ),
  code: t.Optional(t.String({ description: "Machine-readable error token" })),
})

export type ProblemDetails = UnwrapSchema<typeof ProblemDetailsSchema>

export interface HttpErrorOptions {
  cause?: Error
  instance?: string
}

/**
 * Base class for HTTP problem errors in Elysia, adhering to RFC 9457 / RFC 7807.
 * Extends `ElysiaError` so Elysia automatically handles `.toResponse()` when returned or thrown.
 */
export class HttpError<
  Status extends number = number,
> extends ElysiaError<Status> {
  override status: Status
  override response: string
  problemType: string
  problemTitle: string
  readonly code: string
  readonly title: string
  readonly instance?: string

  constructor(
    status: Status,
    code: string,
    title: string,
    response: string = title,
    options?: HttpErrorOptions | Error
  ) {
    const opts = options instanceof Error ? { cause: options } : options
    super(response, opts?.cause)

    this.name = this.constructor.name
    this.status = status
    this.code = code
    this.title = title
    this.problemType = code
    this.problemTitle = title
    this.response = response
    this.instance = opts?.instance
  }

  /**
   * Generates an RFC 9457 compliant Problem Details Response (`application/problem+json`).
   */
  override toResponse(headers?: Record<string, string>): Response {
    const body: Record<string, unknown> = {
      type: this.problemType,
      title: this.problemTitle,
      status: this.status,
      code: this.code,
    }

    if (this.response && this.response !== this.problemTitle) {
      body.detail = this.response
    }

    if (this.instance) {
      body.instance = this.instance
    }

    return new Response(JSON.stringify(body), {
      status: this.status,
      headers: {
        ...headers,
        "content-type": "application/problem+json",
      },
    })
  }
}

// ============================================================================
// 4xx Client Error Classes (RFC 9110 / RFC 9457)
// ============================================================================

/** 400 Bad Request */
export class BadRequest extends HttpError<typeof HTTP_STATUS.BAD_REQUEST> {
  constructor(
    response: string = "Bad Request",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.BAD_REQUEST,
      "bad-request",
      "Bad Request",
      response,
      options
    )
  }
}

/** 401 Unauthorized */
export class Unauthorized extends HttpError<typeof HTTP_STATUS.UNAUTHORIZED> {
  constructor(
    response: string = "Unauthorized",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.UNAUTHORIZED,
      "unauthorized",
      "Unauthorized",
      response,
      options
    )
  }
}

/** 402 Payment Required */
export class PaymentRequired extends HttpError<
  typeof HTTP_STATUS.PAYMENT_REQUIRED
> {
  constructor(
    response: string = "Payment Required",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.PAYMENT_REQUIRED,
      "payment-required",
      "Payment Required",
      response,
      options
    )
  }
}

/** 403 Forbidden */
export class Forbidden extends HttpError<typeof HTTP_STATUS.FORBIDDEN> {
  constructor(
    response: string = "Forbidden",
    options?: HttpErrorOptions | Error
  ) {
    super(HTTP_STATUS.FORBIDDEN, "forbidden", "Forbidden", response, options)
  }
}

/** 404 Not Found */
export class NotFound extends HttpError<typeof HTTP_STATUS.NOT_FOUND> {
  constructor(
    response: string = "Not Found",
    options?: HttpErrorOptions | Error
  ) {
    super(HTTP_STATUS.NOT_FOUND, "not-found", "Not Found", response, options)
  }
}

/** 405 Method Not Allowed */
export class MethodNotAllowed extends HttpError<
  typeof HTTP_STATUS.METHOD_NOT_ALLOWED
> {
  constructor(
    response: string = "Method Not Allowed",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.METHOD_NOT_ALLOWED,
      "method-not-allowed",
      "Method Not Allowed",
      response,
      options
    )
  }
}

/** 406 Not Acceptable */
export class NotAcceptable extends HttpError<
  typeof HTTP_STATUS.NOT_ACCEPTABLE
> {
  constructor(
    response: string = "Not Acceptable",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.NOT_ACCEPTABLE,
      "not-acceptable",
      "Not Acceptable",
      response,
      options
    )
  }
}

/** 407 Proxy Authentication Required */
export class ProxyAuthenticationRequired extends HttpError<
  typeof HTTP_STATUS.PROXY_AUTHENTICATION_REQUIRED
> {
  constructor(
    response: string = "Proxy Authentication Required",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.PROXY_AUTHENTICATION_REQUIRED,
      "proxy-authentication-required",
      "Proxy Authentication Required",
      response,
      options
    )
  }
}

/** 408 Request Timeout */
export class RequestTimeout extends HttpError<
  typeof HTTP_STATUS.REQUEST_TIMEOUT
> {
  constructor(
    response: string = "Request Timeout",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.REQUEST_TIMEOUT,
      "request-timeout",
      "Request Timeout",
      response,
      options
    )
  }
}

/** 409 Conflict */
export class Conflict extends HttpError<typeof HTTP_STATUS.CONFLICT> {
  constructor(
    response: string = "Conflict",
    options?: HttpErrorOptions | Error
  ) {
    super(HTTP_STATUS.CONFLICT, "conflict", "Conflict", response, options)
  }
}

/** 410 Gone */
export class Gone extends HttpError<typeof HTTP_STATUS.GONE> {
  constructor(response: string = "Gone", options?: HttpErrorOptions | Error) {
    super(HTTP_STATUS.GONE, "gone", "Gone", response, options)
  }
}

/** 411 Length Required */
export class LengthRequired extends HttpError<
  typeof HTTP_STATUS.LENGTH_REQUIRED
> {
  constructor(
    response: string = "Length Required",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.LENGTH_REQUIRED,
      "length-required",
      "Length Required",
      response,
      options
    )
  }
}

/** 412 Precondition Failed */
export class PreconditionFailed extends HttpError<
  typeof HTTP_STATUS.PRECONDITION_FAILED
> {
  constructor(
    response: string = "Precondition Failed",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.PRECONDITION_FAILED,
      "precondition-failed",
      "Precondition Failed",
      response,
      options
    )
  }
}

/** 413 Payload Too Large */
export class PayloadTooLarge extends HttpError<
  typeof HTTP_STATUS.PAYLOAD_TOO_LARGE
> {
  constructor(
    response: string = "Payload Too Large",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.PAYLOAD_TOO_LARGE,
      "payload-too-large",
      "Payload Too Large",
      response,
      options
    )
  }
}

/** 414 URI Too Long */
export class UriTooLong extends HttpError<typeof HTTP_STATUS.URI_TOO_LONG> {
  constructor(
    response: string = "URI Too Long",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.URI_TOO_LONG,
      "uri-too-long",
      "URI Too Long",
      response,
      options
    )
  }
}

/** 415 Unsupported Media Type */
export class UnsupportedMediaType extends HttpError<
  typeof HTTP_STATUS.UNSUPPORTED_MEDIA_TYPE
> {
  constructor(
    response: string = "Unsupported Media Type",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.UNSUPPORTED_MEDIA_TYPE,
      "unsupported-media-type",
      "Unsupported Media Type",
      response,
      options
    )
  }
}

/** 416 Range Not Satisfiable */
export class RangeNotSatisfiable extends HttpError<
  typeof HTTP_STATUS.RANGE_NOT_SATISFIABLE
> {
  constructor(
    response: string = "Range Not Satisfiable",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.RANGE_NOT_SATISFIABLE,
      "range-not-satisfiable",
      "Range Not Satisfiable",
      response,
      options
    )
  }
}

/** 417 Expectation Failed */
export class ExpectationFailed extends HttpError<
  typeof HTTP_STATUS.EXPECTATION_FAILED
> {
  constructor(
    response: string = "Expectation Failed",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.EXPECTATION_FAILED,
      "expectation-failed",
      "Expectation Failed",
      response,
      options
    )
  }
}

/** 418 I'm a Teapot */
export class ImATeapot extends HttpError<typeof HTTP_STATUS.IM_A_TEAPOT> {
  constructor(
    response: string = "I'm a teapot",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.IM_A_TEAPOT,
      "im-a-teapot",
      "I'm a teapot",
      response,
      options
    )
  }
}

/** 421 Misdirected Request */
export class MisdirectedRequest extends HttpError<
  typeof HTTP_STATUS.MISDIRECTED_REQUEST
> {
  constructor(
    response: string = "Misdirected Request",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.MISDIRECTED_REQUEST,
      "misdirected-request",
      "Misdirected Request",
      response,
      options
    )
  }
}

/** 422 Unprocessable Content */
export class UnprocessableContent extends HttpError<
  typeof HTTP_STATUS.UNPROCESSABLE_ENTITY
> {
  constructor(
    response: string = "Unprocessable Content",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.UNPROCESSABLE_ENTITY,
      "unprocessable-content",
      "Unprocessable Content",
      response,
      options
    )
  }
}
export { UnprocessableContent as UnprocessableEntity }

/** 423 Locked */
export class Locked extends HttpError<typeof HTTP_STATUS.LOCKED> {
  constructor(response: string = "Locked", options?: HttpErrorOptions | Error) {
    super(HTTP_STATUS.LOCKED, "locked", "Locked", response, options)
  }
}

/** 424 Failed Dependency */
export class FailedDependency extends HttpError<
  typeof HTTP_STATUS.FAILED_DEPENDENCY
> {
  constructor(
    response: string = "Failed Dependency",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.FAILED_DEPENDENCY,
      "failed-dependency",
      "Failed Dependency",
      response,
      options
    )
  }
}

/** 425 Too Early */
export class TooEarly extends HttpError<typeof HTTP_STATUS.TOO_EARLY> {
  constructor(
    response: string = "Too Early",
    options?: HttpErrorOptions | Error
  ) {
    super(HTTP_STATUS.TOO_EARLY, "too-early", "Too Early", response, options)
  }
}

/** 426 Upgrade Required */
export class UpgradeRequired extends HttpError<
  typeof HTTP_STATUS.UPGRADE_REQUIRED
> {
  constructor(
    response: string = "Upgrade Required",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.UPGRADE_REQUIRED,
      "upgrade-required",
      "Upgrade Required",
      response,
      options
    )
  }
}

/** 428 Precondition Required */
export class PreconditionRequired extends HttpError<
  typeof HTTP_STATUS.PRECONDITION_REQUIRED
> {
  constructor(
    response: string = "Precondition Required",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.PRECONDITION_REQUIRED,
      "precondition-required",
      "Precondition Required",
      response,
      options
    )
  }
}

/** 429 Too Many Requests */
export class TooManyRequests extends HttpError<
  typeof HTTP_STATUS.TOO_MANY_REQUESTS
> {
  constructor(
    response: string = "Too Many Requests",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.TOO_MANY_REQUESTS,
      "too-many-requests",
      "Too Many Requests",
      response,
      options
    )
  }
}

/** 431 Request Header Fields Too Large */
export class RequestHeaderFieldsTooLarge extends HttpError<
  typeof HTTP_STATUS.REQUEST_HEADER_FIELDS_TOO_LARGE
> {
  constructor(
    response: string = "Request Header Fields Too Large",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.REQUEST_HEADER_FIELDS_TOO_LARGE,
      "request-header-fields-too-large",
      "Request Header Fields Too Large",
      response,
      options
    )
  }
}

/** 451 Unavailable For Legal Reasons */
export class UnavailableForLegalReasons extends HttpError<
  typeof HTTP_STATUS.UNAVAILABLE_FOR_LEGAL_REASONS
> {
  constructor(
    response: string = "Unavailable For Legal Reasons",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.UNAVAILABLE_FOR_LEGAL_REASONS,
      "unavailable-for-legal-reasons",
      "Unavailable For Legal Reasons",
      response,
      options
    )
  }
}

// ============================================================================
// 5xx Server Error Classes (RFC 9110 / RFC 9457)
// ============================================================================

/** 500 Internal Server Error */
export class InternalServerError extends HttpError<
  typeof HTTP_STATUS.INTERNAL_SERVER_ERROR
> {
  constructor(
    response: string = "Internal Server Error",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "internal-server-error",
      "Internal Server Error",
      response,
      options
    )
  }
}

/** 501 Not Implemented */
export class NotImplemented extends HttpError<
  typeof HTTP_STATUS.NOT_IMPLEMENTED
> {
  constructor(
    response: string = "Not Implemented",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.NOT_IMPLEMENTED,
      "not-implemented",
      "Not Implemented",
      response,
      options
    )
  }
}

/** 502 Bad Gateway */
export class BadGateway extends HttpError<typeof HTTP_STATUS.BAD_GATEWAY> {
  constructor(
    response: string = "Bad Gateway",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.BAD_GATEWAY,
      "bad-gateway",
      "Bad Gateway",
      response,
      options
    )
  }
}

/** 503 Service Unavailable */
export class ServiceUnavailable extends HttpError<
  typeof HTTP_STATUS.SERVICE_UNAVAILABLE
> {
  constructor(
    response: string = "Service Unavailable",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      "service-unavailable",
      "Service Unavailable",
      response,
      options
    )
  }
}

/** 504 Gateway Timeout */
export class GatewayTimeout extends HttpError<
  typeof HTTP_STATUS.GATEWAY_TIMEOUT
> {
  constructor(
    response: string = "Gateway Timeout",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.GATEWAY_TIMEOUT,
      "gateway-timeout",
      "Gateway Timeout",
      response,
      options
    )
  }
}

/** 505 HTTP Version Not Supported */
export class HttpVersionNotSupported extends HttpError<
  typeof HTTP_STATUS.HTTP_VERSION_NOT_SUPPORTED
> {
  constructor(
    response: string = "HTTP Version Not Supported",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.HTTP_VERSION_NOT_SUPPORTED,
      "http-version-not-supported",
      "HTTP Version Not Supported",
      response,
      options
    )
  }
}

/** 506 Variant Also Negotiates */
export class VariantAlsoNegotiates extends HttpError<
  typeof HTTP_STATUS.VARIANT_ALSO_NEGOTIATES
> {
  constructor(
    response: string = "Variant Also Negotiates",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.VARIANT_ALSO_NEGOTIATES,
      "variant-also-negotiates",
      "Variant Also Negotiates",
      response,
      options
    )
  }
}

/** 507 Insufficient Storage */
export class InsufficientStorage extends HttpError<
  typeof HTTP_STATUS.INSUFFICIENT_STORAGE
> {
  constructor(
    response: string = "Insufficient Storage",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.INSUFFICIENT_STORAGE,
      "insufficient-storage",
      "Insufficient Storage",
      response,
      options
    )
  }
}

/** 508 Loop Detected */
export class LoopDetected extends HttpError<typeof HTTP_STATUS.LOOP_DETECTED> {
  constructor(
    response: string = "Loop Detected",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.LOOP_DETECTED,
      "loop-detected",
      "Loop Detected",
      response,
      options
    )
  }
}

/** 510 Not Extended */
export class NotExtended extends HttpError<typeof HTTP_STATUS.NOT_EXTENDED> {
  constructor(
    response: string = "Not Extended",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.NOT_EXTENDED,
      "not-extended",
      "Not Extended",
      response,
      options
    )
  }
}

/** 511 Network Authentication Required */
export class NetworkAuthenticationRequired extends HttpError<
  typeof HTTP_STATUS.NETWORK_AUTHENTICATION_REQUIRED
> {
  constructor(
    response: string = "Network Authentication Required",
    options?: HttpErrorOptions | Error
  ) {
    super(
      HTTP_STATUS.NETWORK_AUTHENTICATION_REQUIRED,
      "network-authentication-required",
      "Network Authentication Required",
      response,
      options
    )
  }
}

/** Type guard to test whether an unknown error is an ElysiaError / HttpError */
export function isHttpError(error: unknown): error is HttpError {
  return error instanceof ElysiaError
}
