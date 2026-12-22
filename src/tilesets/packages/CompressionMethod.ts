/**
 * An enum of the ZIP compression methods that are currently supported
 * for 3TZ archives.
 *
 * This is a subset of the 'compression_method' indicators that are
 * found in a local ZIP entry header, as in "4.4.5 compression method"
 * of https://pkware.cachefly.net/webdocs/APPNOTE/APPNOTE-6.3.10.TXT
 *
 * @internal
 */
export enum CompressionMethod {
  /**
   * The file is stored (no compression)
   */
  STORE = 0,

  /**
   * The file is Deflated
   */
  DEFLATE = 8,

  /**
   * Zstandard (zstd) Compression
   */
  ZSTD = 93,

  /**
   * Zstandard (zstd) Compression (legacy)
   */
  ZSTD_LEGACY = 20,
}
