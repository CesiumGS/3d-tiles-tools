import fs from "fs";

import { defined } from "../../base";
import { DataError } from "../../base";
import { DeveloperError } from "../../base";
import { Iterables } from "../../base";

import { TilesetSource } from "../tilesetData/TilesetSource";

import { IndexEntry } from "./IndexEntry";
import { ArchiveFunctions3tz } from "./ArchiveFunctions3tz";
import { CompressionMethod } from "./CompressionMethod";
import { Compression } from "./Compression";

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

  /**
   * An internal function to access the ZIP index for validation.
   *
   * This is only used by the 3D Tiles Validator. Other clients
   * should never call this function.
   *
   * @returns The ZIP index
   */
  getZipIndex(): IndexEntry[] | undefined {
    return this.zipIndex;
  }

  /** {@inheritDoc TilesetSource.open} */
  async open(fullInputName: string) {
    if (defined(this.fd)) {
      throw new DeveloperError("Source already opened");
    }

    try {
      this.fd = fs.openSync(fullInputName, "r");
    } catch (error) {
      throw new DataError(`${error}`);
    }
    this.zipIndex = ArchiveFunctions3tz.readZipIndex(this.fd);
  }

  /** {@inheritDoc TilesetSource.getKeys} */
  async getKeys(): Promise<AsyncIterable<string>> {
    if (!defined(this.fd) || !this.zipIndex) {
      throw new DeveloperError("Source is not opened. Call 'open' first.");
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
      throw new DeveloperError("Source is not opened. Call 'open' first.");
    }
    const entry = ArchiveFunctions3tz.readEntry(this.fd, this.zipIndex, key);
    if (!entry) {
      return undefined;
    }

    const compressionMethod = entry.compression_method;
    if (compressionMethod === CompressionMethod.STORE) {
      return entry.data;
    }
    try {
      if (compressionMethod === CompressionMethod.DEFLATE) {
        const inflatedData = Compression.uncompressDeflate(entry.data);
        return inflatedData;
      }
      if (
        compressionMethod === CompressionMethod.ZSTD ||
        compressionMethod === CompressionMethod.ZSTD_LEGACY
      ) {
        const inflatedData = Compression.uncompressZstd(entry.data);
        return inflatedData;
      }
    } catch (error) {
      throw new DataError(`${error}`);
    }
    throw new DataError(`Unsupported compression method: ${compressionMethod}`);
  }

  /** {@inheritDoc TilesetSource.close} */
  async close() {
    if (!defined(this.fd) || !this.zipIndex) {
      throw new DeveloperError("Source is not opened. Call 'open' first.");
    }
    try {
      fs.closeSync(this.fd);
    } catch (error) {
      throw new DataError(`${error}`);
    }

    this.fd = undefined;
    this.zipIndex = undefined;
  }
}
