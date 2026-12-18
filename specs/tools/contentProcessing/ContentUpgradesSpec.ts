import fs from "fs";

import { TileFormats } from "../../../src/tilesets";
import { ContentUpgrades } from "../../../src/tools";

import { SpecHelpers } from "../../SpecHelpers";

const SPECS_DATA_BASE_DIRECTORY = SpecHelpers.getSpecsDataBaseDirectory();

describe("ContentUpgrades", function () {
  it("adds BATCH_LENGTH 0 when upgrading a B3DM without a feature table", async function () {
    const input = fs.readFileSync(
      SPECS_DATA_BASE_DIRECTORY + "/legacyB3dmWithoutFeatureTable.b3dm"
    );
    const output = await ContentUpgrades.upgradeB3dmGltf1ToGltf2(
      input,
      undefined,
      "Y"
    );

    const tileData = TileFormats.readTileData(output);
    expect(tileData.header.magic).toBe("b3dm");
    expect(tileData.featureTable.json.BATCH_LENGTH).toBe(0);
    expect(tileData.batchTable.json).toEqual({});

    const glb = tileData.payload;
    expect(glb.readUInt32LE(4)).toBe(2);
  });
});
