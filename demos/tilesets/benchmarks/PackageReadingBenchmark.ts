import fs from "fs";
import util from "util";
import { performance } from "perf_hooks";

import { Iterables } from "3d-tiles-tools";
import { TilesetSource } from "3d-tiles-tools";
import { TilesetSource3tz } from "3d-tiles-tools";
import { TilesetSource3dtiles } from "3d-tiles-tools";

import { BenchmarkUtils } from "./BenchmarkUtils";
import { Arrays } from "./Arrays";

import { Loggers } from "3d-tiles-tools";
const logger = Loggers.get("demos/benchmarks");

// A compile-time flag indicating whether .3dtiles
// should be included in the test
const RUN_3DTILES = false;

/**
 * Reads all entries from the given source, repeatedly and in random
 * order, printing timing information.
 *
 * @param tilesetSource The tileset source
 * @param fullInputFileName The full input file name
 * @param configString A string describing the configuration
 * of the benchmark, only used for logging
 */
async function readTilesetSource(
  tilesetSource: TilesetSource,
  fullInputFileName: string,
  configString: string
) {
  const messageA = util.format("Reading %s ...", configString);
  logger.info(messageA);

  let beforeMs = 0;
  await tilesetSource.open(fullInputFileName);

  const keys = await Iterables.asyncToArray(await tilesetSource.getKeys());

  let totalBytes = 0;
  const passes = 5;
  for (let i = 0; i < passes + 1; i++) {
    // Don't measure the first pass (as a 'warmup')
    if (i === 1) {
      beforeMs = performance.now();
      totalBytes = 0;
    }
    for (const key of keys) {
      const content = await tilesetSource.getValue(key);
      if (content) {
        totalBytes += content.length;
      }
    }
    Arrays.shuffle(keys, "0");
  }
  await tilesetSource.close();
  const afterMs = performance.now();
  const durationMs = afterMs - beforeMs;
  const messageB = util.format(
    "Reading %s DONE (%f passes, %f bytes total), duration %f ms",
    configString,
    passes,
    totalBytes,
    durationMs
  );
  logger.info(messageB);
}

async function run() {
  logger.info("Running test");

  const configs = BenchmarkUtils.createBenchmarkConfigs();

  const inputDirectory = "./data/";
  if (!fs.existsSync(inputDirectory)) {
    throw new Error("Input directory not found");
  }

  for (const config of configs) {
    const configString = BenchmarkUtils.createConfigString(config);
    const inputFilePrefix = inputDirectory + configString;

    const tilesetSource3tz = new TilesetSource3tz();
    await readTilesetSource(
      tilesetSource3tz,
      inputFilePrefix + ".3tz",
      "3TZ     " + configString
    );

    if (RUN_3DTILES) {
      const tilesetSource3dtiles = new TilesetSource3dtiles();
      await readTilesetSource(
        tilesetSource3dtiles,
        inputFilePrefix + ".3dtiles",
        "3DTILES " + configString
      );
    }
  }

  logger.info("Running test DONE");
}

void run();
