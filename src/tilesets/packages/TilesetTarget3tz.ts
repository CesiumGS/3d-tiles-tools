import fs from "fs";
import path from "path";

import { Uint8ArrayReader } from "@zip.js/zip.js";
import { ZipWriter } from "@zip.js/zip.js";
import { ZipWriterAddDataOptions } from "@zip.js/zip.js";

import { TilesetTarget } from "../tilesetData/TilesetTarget";
import { TilesetError } from "../tilesetData/TilesetError";

import { IndexBuilder } from "./IndexBuilder";
import { CompressionMethod } from "./CompressionMethod";
import { ZipUtils } from "./ZipUtils";

/**
 * Implementation of a TilesetTarget that creates a 3TZ file.
 *
 * @internal
 */
export class TilesetTarget3tz implements TilesetTarget {
  /**
   * The ZIP writer from zip.js
   */
  private zipWriter: ZipWriter<unknown> | undefined;

  /**
   * The compression method to use
   */
  private readonly compressionMethod: CompressionMethod;

  /**
   * The compression level, in [0, 9]
   */
  private readonly compressionLevel: number;

  /**
   * The index builder that will be used to generate
   * the `"@3dtilesIndex1@"` file for the 3TZ file.
   */
  private readonly indexBuilder: IndexBuilder;

  /**
   * Creates a new instance
   *
   * @param [compressionMethod=CompressionMethod.DEFLATE] The compression method
   * @param [compressionLevel=0] The compression level, in [0, 9]
   */
  constructor(
    compressionMethod: CompressionMethod = CompressionMethod.DEFLATE,
    compressionLevel: number = 0
  ) {
    this.compressionMethod = compressionMethod;
    this.compressionLevel = compressionLevel;
    this.indexBuilder = new IndexBuilder();
  }

  /** {@inheritDoc TilesetTarget.begin} */
  async begin(fullOutputName: string, overwrite: boolean) {
    if (fs.existsSync(fullOutputName)) {
      if (overwrite) {
        fs.unlinkSync(fullOutputName);
      } else {
        throw new TilesetError("File already exists: " + fullOutputName);
      }
    } else {
      const directory = path.dirname(fullOutputName);
      if (!fs.existsSync(directory)) {
        fs.mkdirSync(directory, { recursive: true });
      }
    }
    if (this.zipWriter) {
      throw new TilesetError("Target already opened");
    }
    ZipUtils.ensureInitialized();

    // Create a ZIP writer for zip.js. Don't ask...
    const fd = fs.openSync(fullOutputName, "w");
    const writable = new WritableStream<Uint8Array>({
      write(chunk) {
        fs.writeSync(fd, chunk, 0, chunk.length);
      },
      close() {
        fs.closeSync(fd);
      },
      abort() {
        fs.closeSync(fd);
      },
    });
    this.zipWriter = new ZipWriter(writable, {
      dataDescriptor: false,
    });
  }

  /** {@inheritDoc TilesetTarget.addEntry} */
  async addEntry(key: string, content: Buffer): Promise<void> {
    if (!this.zipWriter) {
      throw new TilesetError("Target is not opened. Call 'begin' first.");
    }

    // The options for adding the entry.
    // That 'extendedTimeStamp: false' is important,
    // because the 'ArchiveFunctions3tz' are just
    // not a complete, robust ZIP reader.
    const options: ZipWriterAddDataOptions = {
      compressionMethod: this.compressionMethod,
      level: this.compressionLevel,
      extendedTimestamp: false,
    };
    const entryMetadata = await this.zipWriter.add(
      key,
      new Uint8ArrayReader(content),
      options
    );
    this.indexBuilder.addEntry(key, entryMetadata.compressedSize);
  }

  /** {@inheritDoc TilesetTarget.end} */
  async end() {
    if (!this.zipWriter) {
      throw new TilesetError("Target is not opened. Call 'begin' first.");
    }

    // Create the index data, and add it as the LAST entry of the ZIP,
    // uncompressed
    const indexData = this.indexBuilder.createBuffer();

    // That 'extendedTimeStamp: false' is important,
    // because the 'ArchiveFunctions3tz' are just
    // not a complete, robust ZIP reader.
    const options: ZipWriterAddDataOptions = {
      compressionMethod: CompressionMethod.STORE,
      level: 0,
      extendedTimestamp: false,
    };
    await this.zipWriter.add(
      "@3dtilesIndex1@",
      new Uint8ArrayReader(indexData),
      options
    );

    const writer = this.zipWriter;
    this.zipWriter = undefined;
    await writer.close();
  }
}
