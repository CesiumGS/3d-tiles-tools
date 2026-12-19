import zlib from "zlib";
import { Compressor } from "zstd-napi";
import { Decompressor } from "zstd-napi";

import { Buffers } from "../../base";

/**
 * Utility methods for compression based on buffers.
 *
 * @internal
 */
export class Compression {
  /**
   * Uncompress the data in the given buffer, if its magic
   * bytes indicate a known compression method (GZIP or
   * ZLIB or ZSTD), and return the result.
   *
   * If the buffer is not using a known compression method,
   * then it is returned unmodified.
   *
   * @param buffer - The buffer
   * @returns The result
   */
  static uncompressOptional(buffer: Buffer) {
    if (Buffers.isGzipped(buffer)) {
      return Compression.uncompressGzip(buffer);
    }
    if (Buffers.isZlibCompressed(buffer)) {
      return Compression.uncompressZlib(buffer);
    }
    if (Buffers.isZstdCompressed(buffer)) {
      return Compression.uncompressZstd(buffer);
    }
    return buffer;
  }

  /**
   * Uncompress the given GZIP-compressed buffer
   *
   * @param buffer - The buffer
   * @returns The result
   */
  static uncompressGzip(buffer: Buffer): Buffer {
    const result = zlib.gunzipSync(buffer);
    return result;
  }

  /**
   * Compress the given buffer with GZIP
   *
   * @param buffer - The buffer
   * @param level - The compression level, in [0,9] (default: 6)
   * @returns The result
   */
  static compressGzip(buffer: Buffer, level: number): Buffer {
    const result = zlib.gzipSync(buffer, {
      level: level,
    });
    return result;
  }

  /**
   * Uncompress the given ZLIB-compressed buffer
   *
   * @param buffer - The buffer
   * @returns The result
   */
  static uncompressZlib(buffer: Buffer): Buffer {
    const result = zlib.inflateSync(buffer);
    return result;
  }

  /**
   * Compress the given buffer with ZLIB
   *
   * @param buffer - The buffer
   * @param level - The compression level, in [0,9] (default: 6)
   * @returns The result
   */
  static compressZlib(buffer: Buffer, level: number): Buffer {
    const result = zlib.deflateSync(buffer, {
      level: level,
    });
    return result;
  }

  /**
   * Uncompress the given ZSTD-compressed buffer
   *
   * @param buffer - The buffer
   * @returns The result
   */
  static uncompressZstd(buffer: Buffer): Buffer {
    const decompressor = new Decompressor();
    const result = decompressor.decompress(buffer);
    return result;
  }

  /**
   * Compress the given buffer with ZSTD (ZStandard)
   *
   * @param buffer - The buffer
   * @param level - The compression level, in [0,9] (default: 3)
   * @returns The result
   */
  static compressZstd(buffer: Buffer, level: number): Buffer {
    const compressor = new Compressor();
    compressor.setParameters({
      compressionLevel: level,
    });
    const result = compressor.compress(buffer);
    return result;
  }

  /**
   * Uncompress the given DEFLATE-compressed buffer
   *
   * @param buffer - The buffer
   * @returns The result
   */
  static uncompressDeflate(buffer: Buffer): Buffer {
    const result = zlib.inflateRawSync(buffer);
    return result;
  }

  /**
   * Compress the given buffer with DEFLATE
   *
   * @param buffer - The buffer
   * @param level - The compression level, in [0,9] (default: 6)
   * @returns The result
   */
  static compressDeflate(buffer: Buffer, level: number): Buffer {
    const result = zlib.deflateRawSync(buffer, {
      level: level,
    });
    return result;
  }
}
