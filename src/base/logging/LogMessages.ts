import { Logger } from "pino";

/**
 * Utility class for printing log messages
 */
export class LogMessages {
  /**
   * The identifiers for the warnings that have already been printed
   */
  private static readonly warnIdentifiers = new Set<string>();

  /**
   * Print the given message as a warning with the given logger, if a
   * message with the given identifier has not been printed yet.
   *
   * The caller should make sure that the given identifier is unique.
   * This can be accomplished by giving it a format that follows the
   * pattern "<package name>/<class name>/<warning reason>".
   *
   * @param logger - The logger
   * @param identifier - The identifier
   * @param message - The message
   */
  static warnOnce(logger: Logger, identifier: string, message: string) {
    if (LogMessages.warnIdentifiers.has(identifier)) {
      return;
    }
    logger.warn(message);
    // This is not part of the Logger API!:
    logger.flush();
    LogMessages.warnIdentifiers.add(identifier);
  }
}
