import { LogFactory } from "@NamelessLiberty/logger";

export class LynxLogger {
  private readonly factory: LogFactory;

  constructor(context: string) {
    this.factory = new LogFactory(context, { parentModule: "Lynx" });
  }

  log(message: unknown, ...optionalParams: unknown[]) {
    this.factory.info(String(message), ...optionalParams);
  }

  info(message: unknown, ...optionalParams: unknown[]) {
    this.factory.info(String(message), ...optionalParams);
  }

  error(message: unknown, ...optionalParams: unknown[]) {
    this.factory.error(String(message), ...optionalParams);
  }

  warn(message: unknown, ...optionalParams: unknown[]) {
    this.factory.warn(String(message), ...optionalParams);
  }

  debug(message: unknown, ...optionalParams: unknown[]) {
    this.factory.debug(String(message), ...optionalParams);
  }

  verbose(message: unknown, ...optionalParams: unknown[]) {
    this.factory.debug(String(message), ...optionalParams);
  }
}

export const createLogger = (context: string) => {
  return new LynxLogger(context);
};
