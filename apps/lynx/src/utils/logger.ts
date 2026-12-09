export class LynxLogger {
  private readonly prefix: string

  constructor(context: string) {
    this.prefix = `[Lynx:${context}]`
  }

  log(message: unknown, ...optionalParams: unknown[]) {
    console.info(this.prefix, message, ...optionalParams)
  }

  info(message: unknown, ...optionalParams: unknown[]) {
    console.info(this.prefix, message, ...optionalParams)
  }

  error(message: unknown, ...optionalParams: unknown[]) {
    console.error(this.prefix, message, ...optionalParams)
  }

  warn(message: unknown, ...optionalParams: unknown[]) {
    console.warn(this.prefix, message, ...optionalParams)
  }

  debug(message: unknown, ...optionalParams: unknown[]) {
    console.debug(this.prefix, message, ...optionalParams)
  }

  verbose(message: unknown, ...optionalParams: unknown[]) {
    console.debug(this.prefix, message, ...optionalParams)
  }
}

export const createLogger = (context: string) => {
  return new LynxLogger(context)
}
