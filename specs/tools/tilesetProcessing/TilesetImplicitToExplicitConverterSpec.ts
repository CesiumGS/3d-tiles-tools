import fs from "fs";

import { Paths } from "../../../src/base";

import { TilesetOperations } from "../../../src/tools";

import { SpecHelpers } from "../../SpecHelpers";

const SPECS_DATA_BASE_DIRECTORY = SpecHelpers.getSpecsDataBaseDirectory();
const INPUT_BASE_DIRECTORY = SPECS_DATA_BASE_DIRECTORY + "/implicitToExplicit/";
const OUTPUT_BASE_DIRECTORY =
  SPECS_DATA_BASE_DIRECTORY + "/output/implicitToExplicit/";
const overwrite = true;

fdescribe("TilesetImplicitToExplicitConverter", function () {
  afterEach(function () {
    SpecHelpers.forceDeleteDirectory(
      SPECS_DATA_BASE_DIRECTORY + "/output/implicitToExplicit"
    );
  });

  it("converts implicitMultipleContents into the explicit representation", async function () {
    const testDirectoryName = "implicitMultipleContents";
    const input = INPUT_BASE_DIRECTORY + testDirectoryName;
    const output = OUTPUT_BASE_DIRECTORY + testDirectoryName;

    await TilesetOperations.implicitToExplicit(input, output, overwrite);

    // Ensure that the single 'tileset.json' contains the
    // proper content URIs
    const tilesetJsonBuffer = fs.readFileSync(
      Paths.join(output, "tileset.json")
    );
    const tileset = JSON.parse(tilesetJsonBuffer.toString());
    const actualContentUris = await SpecHelpers.collectExplicitContentUris(
      tileset.root
    );
    actualContentUris.sort();

    // All contents are in level 1.
    // All contents are available at (0, 0)
    // Content 0 is also available at (0, 1)
    // Content 1 is also available at (1, 0)
    // Content 2 is also available at (1, 1)
    const expectedContentUris = [
      "content/content0_1__0_0.glb",
      "content/content0_1__0_1.glb",
      "content/content1_1__0_0.glb",
      "content/content1_1__1_0.glb",
      "content/content2_1__0_0.glb",
      "content/content2_1__1_1.glb",
    ];
    expect(actualContentUris).toEqual(expectedContentUris);
  });

  it("converts multipleImplicit into the explicit representation", async function () {
    const testDirectoryName = "multipleImplicit";
    const input = INPUT_BASE_DIRECTORY + testDirectoryName;
    const output = OUTPUT_BASE_DIRECTORY + testDirectoryName;

    await TilesetOperations.implicitToExplicit(input, output, overwrite);

    // Ensure that the single 'tileset.json' contains the
    // proper content URIs
    const tilesetJsonBuffer = fs.readFileSync(
      Paths.join(output, "tileset.json")
    );
    const tileset = JSON.parse(tilesetJsonBuffer.toString());
    const actualContentUris = await SpecHelpers.collectExplicitContentUris(
      tileset.root
    );
    actualContentUris.sort();

    // All contents are in level 1.
    // In the first implicit tileset, (0, 0) and (0, 1) are available
    // In the second implicit tileset, (1, 0) and (1, 1) are available
    const expectedContentUris = [
      "implicitA/content/content_1__0_0.glb",
      "implicitA/content/content_1__0_1.glb",
      "implicitB/content/content_1__1_0.glb",
      "implicitB/content/content_1__1_1.glb",
    ];
    expect(actualContentUris).toEqual(expectedContentUris);
  });
});
