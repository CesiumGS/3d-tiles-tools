import fs from "fs";

import { defined } from "../../base";
import { Iterables } from "../../base";
import { LogMessages } from "../../base";

import { TilesetSource } from "../tilesetData/TilesetSource";
import { TilesetError } from "../tilesetData/TilesetError";

import { IndexEntry } from "./IndexEntry";
import { ArchiveFunctions3tz } from "./ArchiveFunctions3tz";
import { CompressionMethod } from "./CompressionMethod";
import { Compression } from "./Compression";

import { Loggers } from "../../base";
const logger = Loggers.get("TilesetSource3tz");

/**
 * Implementation of a TilesetSource based on a 3TZ file.
 *
 * @internal
 */
export class TilesetSource3tz implements TilesetSource {
  /**
   * The file descriptor that was created from the input file
   */
  private fd: number | undefined;

  /**
   * The ZIP index.
   *
   * This is created from the `"@3dtilesIndex1@"` file of a 3TZ file.
   *
   * It is an array of `IndexEntry` objects, sorted by the MD5 hash,
   * in ascending order.
   */
  private zipIndex: IndexEntry[] | undefined;

  /**
   * Default constructor
   */
  constructor() {
    this.fd = undefined;
    this.zipIndex = undefined;
  }

  /** {@inheritDoc TilesetSource.open} */
  async open(fullInputName: string) {
    if (defined(this.fd)) {
      throw new TilesetError("Source already opened");
    }

    this.fd = fs.openSync(fullInputName, "r");
    this.zipIndex = ArchiveFunctions3tz.readZipIndex(this.fd);
  }

  /** {@inheritDoc TilesetSource.getKeys} */
  async getKeys(): Promise<AsyncIterable<string>> {
    if (!defined(this.fd) || !this.zipIndex) {
      throw new TilesetError("Source is not opened. Call 'open' first.");
    }
    return Iterables.makeAsync(
      TilesetSource3tz.createKeysIterable(this.fd, this.zipIndex)
    );
  }

  /**
   * Returns an iterable over all keys (file names) that appear in
   * the ZIP file that the given file descriptor points to, based
   * on the given set of ZIP index entries
   *
   * @param fd - The file descriptor
   * @param zipIndex - The ZIP index
   * @returns The iterable
   */
  private static createKeysIterable(
    fd: number,
    zipIndex: IndexEntry[]
  ): Iterable<string> {
    const iterable = {
      [Symbol.iterator]: function* (): Iterator<string> {
        for (let index = 0; index < zipIndex.length; index++) {
          const entry = zipIndex[index];
          const offset = entry.offset;
          const fileName = ArchiveFunctions3tz.readFileName(fd, offset);
          yield fileName;
        }
      },
    };
    return iterable;
  }

  /** {@inheritDoc TilesetSource.getValue} */
  async getValue(key: string): Promise<Buffer | undefined> {
    if (!defined(this.fd) || !this.zipIndex) {
      throw new TilesetError("Source is not opened. Call 'open' first.");
    }
    const entry = ArchiveFunctions3tz.readEntry(this.fd, this.zipIndex, key);
    if (!entry) {
      return undefined;
    }

    const compressionMethod = entry.compression_method;
    if (compressionMethod === CompressionMethod.STORE) {
      return entry.data;
    }
    if (compressionMethod === CompressionMethod.DEFLATE) {
      const inflatedData = Compression.uncompressDeflate(entry.data);
      return inflatedData;
    }
    if (compressionMethod === CompressionMethod.ZSTD) {
      const inflatedData = Compression.uncompressZstd(entry.data);
      return inflatedData;
    }
    LogMessages.warnOnce(
      logger,
      "tilesets/packages/TilesetSource3tz/unsupported-compression-method",
      `Unsupported compression method: ${compressionMethod}`
    );
    return entry.data;
  }

  /** {@inheritDoc TilesetSource.close} */
  async close() {
    if (!defined(this.fd) || !this.zipIndex) {
      throw new TilesetError("Source is not opened. Call 'open' first.");
    }
    fs.closeSync(this.fd);

    this.fd = undefined;
    this.zipIndex = undefined;
  }
}
