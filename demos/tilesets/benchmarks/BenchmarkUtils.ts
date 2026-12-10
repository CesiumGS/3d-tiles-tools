import util from "util";
import seedrandom from "seedrandom";

import { BenchmarkConfig } from "./BenchmarkConfig";

import { TilesetEntry } from "3d-tiles-tools";
import { CompressionMethod } from "3d-tiles-tools";

/**
 * Methods related to the 3D Tiles Package benchmarks.
 */
export class BenchmarkUtils {
  /**
   * Creates a buffer that contains the JSON data of an unspecified (but
   * complete and valid) tileset JSON file.
   *
   * @returns The Buffer containing dummy JSON data
   */
  static createDummyTilesetJsonBuffer(): Buffer {
    const dummyTilesetJsonString = `
  {
    "asset" : {
      "version" : "1.1"
    },
    "geometricError" : 2.0,
    "root" : {
      "refine" : "REPLACE",
      "boundingVolume" : {
        "box" : [ 0.5, 0.5, 0.5, 0.5, 0.0, 0.0, 0.0, 0.5, 0.0, 0.0, 0.0, 0.5 ]
      },
      "geometricError" : 1.0
    }
  }
  `;
    const dummyTilesetJsonBuffer = Buffer.from(dummyTilesetJsonString, "utf-8");
    return dummyTilesetJsonBuffer;
  }

  /**
   * Returns a list of benchmark configurations.
   *
   * @returns The list
   */
  static createBenchmarkConfigs(): BenchmarkConfig[] {
    const configs: BenchmarkConfig[] = [];

    configs.push(...BenchmarkUtils.createBasicBenchmarkConfigs());
    configs.push(...BenchmarkUtils.createSizeBenchmarkConfigs());
    configs.push(...BenchmarkUtils.createCompressionBenchmarkConfigs());

    return configs;
  }

  /**
   * Returns a list of benchmark configurations.
   *
   * @returns The list
   */
  static createCompressionBenchmarkConfigs(): BenchmarkConfig[] {
    const configs: BenchmarkConfig[] = [];

    // Configurations that vary in the randomness and
    // compression options, with a fixed number of
    // entries and sizes
    const numEntries = 5000;
    const minSize = 10000;
    const maxSize = 100000;
    function add(c: any) {
      configs.push({
        numEntries: numEntries,
        minSize: minSize,
        maxSize: maxSize,
        randomAmount: c.randomAmount,
        compressionMethod: c.compressionMethod,
        compressionLevel: c.compressionLevel,
      });
    }

    // prettier-ignore
    {
      add({ randomAmount: 0.3, compressionMethod: CompressionMethod.STORE, compressionLevel: 0 });
      
      // Low randomness, DEFLATE/ZSTD, different levels
      add({ randomAmount: 0.3, compressionMethod: CompressionMethod.DEFLATE, compressionLevel: 1 });
      add({ randomAmount: 0.3, compressionMethod: CompressionMethod.DEFLATE, compressionLevel: 6 });
      add({ randomAmount: 0.3, compressionMethod: CompressionMethod.DEFLATE, compressionLevel: 9 });

      add({ randomAmount: 0.3, compressionMethod: CompressionMethod.ZSTD, compressionLevel: 1 });
      add({ randomAmount: 0.3, compressionMethod: CompressionMethod.ZSTD, compressionLevel: 6 });
      add({ randomAmount: 0.3, compressionMethod: CompressionMethod.ZSTD, compressionLevel: 9 });

      // High randomness, DEFLATE/ZSTD, different levels
      add({ randomAmount: 0.7, compressionMethod: CompressionMethod.DEFLATE, compressionLevel: 1 });
      add({ randomAmount: 0.7, compressionMethod: CompressionMethod.DEFLATE, compressionLevel: 6 });
      add({ randomAmount: 0.7, compressionMethod: CompressionMethod.DEFLATE, compressionLevel: 9 });

      add({ randomAmount: 0.7, compressionMethod: CompressionMethod.ZSTD, compressionLevel: 1 });
      add({ randomAmount: 0.7, compressionMethod: CompressionMethod.ZSTD, compressionLevel: 6 });
      add({ randomAmount: 0.7, compressionMethod: CompressionMethod.ZSTD, compressionLevel: 9 });
    }

    return configs;
  }

  /**
   * Returns a list of benchmark configurations.
   *
   * @returns The list
   */
  static createSizeBenchmarkConfigs(): BenchmarkConfig[] {
    const configs: BenchmarkConfig[] = [];

    // A single configuration that provokes exceeding
    // the 4 GB limit
    const randomAmount = 0.1;
    const compressionMethod = CompressionMethod.DEFLATE;
    const compressionLevel = 6;
    configs.push({
      numEntries: 400000,
      minSize: 100000,
      maxSize: 200000,
      randomAmount: randomAmount,
      compressionMethod: compressionMethod,
      compressionLevel: compressionLevel,
    });
    return configs;
  }

  /**
   * Returns a list of benchmark configurations.
   *
   * @returns The list
   */
  static createBasicBenchmarkConfigs(): BenchmarkConfig[] {
    const configs: BenchmarkConfig[] = [];

    // Configurations that vary in the number of entries
    // and their sizes, with with fixed randomness and
    // compression options
    const randomAmount = 0.1;
    const compressionMethod = CompressionMethod.DEFLATE;
    const compressionLevel = 6;
    function add(c: any) {
      configs.push({
        numEntries: c.numEntries,
        minSize: c.minSize,
        maxSize: c.maxSize,
        randomAmount: randomAmount,
        compressionMethod: compressionMethod,
        compressionLevel: compressionLevel,
      });
    }
    add({ numEntries: 100, minSize: 1000, maxSize: 1000 });
    add({ numEntries: 1000, minSize: 1000, maxSize: 1000 });
    add({ numEntries: 10000, minSize: 1000, maxSize: 1000 });
    add({ numEntries: 100000, minSize: 1000, maxSize: 1000 });

    add({ numEntries: 10, minSize: 10000, maxSize: 100000 });
    add({ numEntries: 100, minSize: 10000, maxSize: 100000 });
    add({ numEntries: 1000, minSize: 10000, maxSize: 100000 });

    add({ numEntries: 10, minSize: 10000, maxSize: 10000000 });
    add({ numEntries: 100, minSize: 10000, maxSize: 10000000 });
    add({ numEntries: 1000, minSize: 10000, maxSize: 10000000 });

    return configs;
  }

  /**
   * Creates an unspecified string containing information about the
   * given configuration, that may be used as part of a file name
   * or log message.
   *
   * @param config The configuration
   * @returns The string
   */
  static createConfigString(config: BenchmarkConfig): string {
    const numEntries = config.numEntries;
    const minSize = config.minSize;
    const maxSize = config.maxSize;
    const randomAmount = config.randomAmount;
    const compressionMethod = config.compressionMethod;
    const compressionLevel = config.compressionLevel;
    const configString = util.format(
      "numEntries %d - minSize %d - maxSize %d - randomAmount %f - compressionMethod %d - compressionLevel %d",
      numEntries,
      minSize,
      maxSize,
      randomAmount,
      compressionMethod,
      compressionLevel
    );
    return configString;
  }

  /**
   * Creates a generator that allows iterating over "dummy" entries
   * for a 3D tiles data set, in the form of TilesetEntry objects.
   *
   * The sizes of the TilesetEntry#value buffers will be randomized
   * in the specified range, with the given random seed.
   *
   * @param numEntries The number of entries to generate
   * @param minSize The minimum size of an entry, inclusive
   * @param maxSize The maximum size of an entry, exclusive
   * @param seed The random seed. An arbitrary string.
   * @returns The generator for entry objects
   */
  static createDummyEntriesIterable(
    config: BenchmarkConfig
  ): Iterable<TilesetEntry> {
    return BenchmarkUtils.createDummyEntriesIterableInternal(
      config.numEntries,
      config.minSize,
      config.maxSize,
      config.randomAmount,
      "0"
    );
  }

  /**
   * Creates a generator that allows iterating over "dummy" entries
   * for a 3D tiles data set, in the form of TilesetEntry objects.
   *
   * The sizes of the TilesetEntry#value buffers will be randomized
   * in the specified range, with the given random seed.
   *
   * The buffers will contain random data that consists of chunks.
   * Some details are intentionally unspecified here.
   *
   * @param numEntries The number of entries to generate
   * @param minSize The minimum size of an entry, inclusive
   * @param maxSize The maximum size of an entry, exclusive
   * @param randomAmount The amount of "randomness" in the data,
   * as a value in [0, 1].
   * @param seed The random seed. An arbitrary string.
   * @return The generator for entry objects
   */
  static createDummyEntriesIterableInternal(
    numEntries: number,
    minSize: number,
    maxSize: number,
    randomAmount: number,
    seed: string
  ): Iterable<TilesetEntry> {
    const iterable = {
      [Symbol.iterator]: function* () {
        const random = seedrandom(seed);
        for (let index = 0; index < numEntries; index++) {
          const key = "example" + index + ".glb";
          const r = random();
          const size = Math.floor(minSize + r * (maxSize - minSize));
          const buffer = BenchmarkUtils.createRandomData(
            size,
            random,
            randomAmount
          );
          const entry = {
            key: key,
            value: buffer,
          };
          yield entry;
        }
      },
    };
    return iterable;
  }

  /**
   * Creates a buffer with the given size, containing random data.
   *
   * The randomness is sourced from the given function, which
   * returns values in [0,1].
   *
   * The amount of randomness is determined by the given value
   * of the 'randomAmount'. The exact structure and nature of
   * the randomness is not specified, but it consists of
   * "chunks" with random lengths that contain the same (random)
   * value.
   *
   * @param size - The size
   * @param randomFunction - The random function
   * @param randomAmount - The random amount (in [0,1])
   * @returns The data
   */
  private static createRandomData(
    size: number,
    randomFunction: () => number,
    randomAmount: number
  ): Buffer {
    const buffer = Buffer.alloc(size);
    const ratio = Math.max(0, Math.min(1, randomAmount));
    if (ratio === 0 || size === 0) {
      return buffer;
    }
    const MIN_CHUNK = 8;
    const MAX_CHUNK = 1024;
    const lengthRange = MAX_CHUNK - MIN_CHUNK + 1;

    let offset = 0;
    while (offset < size) {
      const remaining = size - offset;
      const rawLength = Math.floor(randomFunction() * lengthRange) + MIN_CHUNK;
      const chunkLength = Math.min(rawLength, remaining);

      if (randomFunction() < ratio) {
        for (let i = 0; i < chunkLength; i++) {
          const value = Math.floor(randomFunction() * 256);
          buffer[offset + i] = value;
        }
      } else {
        const value = Math.floor(randomFunction() * 256);
        buffer.fill(value, offset, offset + chunkLength);
      }
      offset += chunkLength;
    }

    return buffer;
  }
}
