import { TilesetSources } from "../../../src/tilesets";

import { SpecHelpers } from "../../SpecHelpers";

const SPECS_DATA_BASE_DIRECTORY = SpecHelpers.getSpecsDataBaseDirectory();
const BASE_DIRECTORY = SPECS_DATA_BASE_DIRECTORY + "/packages/compression/";

const testCases = [
  {
    name: "basicProcessing-mixed.3tz",
  },
  {
    name: "basicProcessing-zstd.3tz",
  },
  {
    name: "tileset-zstd-content-only.3tz",
  },
  {
    name: "tileset-zstd.3tz",
  },
  {
    name: "valid-bzip2-unsupported.3tz",
    expectedError: "DataError",
  },
  {
    name: "valid-zstd-bad-crc.3tz",
  },
  {
    name: "valid-zstd-corrupt-frame.3tz",
    expectedError: "DataError",
  },
  {
    name: "valid-zstd-legacy-id20.3tz",
  },
  {
    name: "valid-zstd.3tz",
  },
];

for (const testCase of testCases) {
  describe(`TilesetSource3tz compression: ${testCase.name}`, function () {
    it("throws when trying to access it before calling 'open'", async function () {
      let actualError: unknown | undefined = undefined;
      try {
        const fullName = BASE_DIRECTORY + testCase.name;
        const tilesetSource = await TilesetSources.createAndOpen(fullName);
        const keys = await tilesetSource.getKeys();
        for await (const key of keys) {
          await tilesetSource.getValue(key);
        }
        await tilesetSource.close();
      } catch (error) {
        actualError = error;
      }
      if (!testCase.expectedError) {
        expect(actualError).toBeUndefined();
      } else {
        expect(actualError).toBeDefined();
      }
    });
  });
}
