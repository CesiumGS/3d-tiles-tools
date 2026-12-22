import * as zstd from "zstd-napi";
import { registerCodec } from "@zip.js/zip.js";

/**
 * Internal utility methods for using "zstd-napi" with "zip.js".
 * VERY internal, FWIW.
 *
 * @internal
 */
export class ZipUtils {
  /**
   * Whether zip.js was already initialized with the zstd-napi codec
   */
  private static initialized = false;

  /**
   * Ensure that zip.js is initialized with the zstd-napi codec
   */
  static ensureInitialized() {
    if (ZipUtils.initialized) {
      return;
    }

    /**
     * A TransformStream based on zstd-napi
     */
    class ZstdCompressionStream extends TransformStream {
      constructor(_format: any, options: any = {}) {
        const chunks: Buffer[] = [];
        super({
          transform(chunk) {
            chunks.push(Buffer.from(chunk));
          },
          async flush(controller) {
            const input = Buffer.concat(chunks);
            const compressionLevel = options?.level ?? 0;
            const compressed = zstd.compress(input, {
              compressionLevel: compressionLevel,
            });
            controller.enqueue(new Uint8Array(compressed));
          },
        });
      }
    }

    /**
     * A TransformStream based on zstd-napi
     */
    class ZstdDecompressionStream extends TransformStream {
      constructor() {
        const chunks: Buffer[] = [];
        super({
          transform(chunk) {
            chunks.push(Buffer.from(chunk));
          },
          async flush(controller) {
            const input = Buffer.concat(chunks);
            const decompressed = zstd.decompress(input);
            controller.enqueue(new Uint8Array(decompressed));
          },
        });
      }
    }

    registerCodec({
      compressionMethod: 93,
      format: "zstd",
      versionNeeded: 63,
      CompressionStream: ZstdCompressionStream,
      DecompressionStream: ZstdDecompressionStream,
    });

    ZipUtils.initialized = true;
  }
}
