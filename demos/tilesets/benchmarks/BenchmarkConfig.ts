/**
 * A single configuration for a tileset data benchmark
 */
export interface BenchmarkConfig {
  /**
   * The number of entries for the tileset
   */
  numEntries: number;

  /**
   * The minimum size of each entry, inclusive
   */
  minSize: number;

  /**
   * The maximum size of each entry, exclusive
   */
  maxSize: number;

  /**
   * A value in [0, 1], describing the amount of randomness
   * in each data blob.
   */
  randomAmount: number;

  /**
   * The compression method, as in the 'CompressionMethod' enum
   */
  compressionMethod: number;

  /**
   * The compression level, in [0, 9]
   */
  compressionLevel: number;
}
