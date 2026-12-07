import fs from "fs";

import { Paths } from "../../../src/base";

import { TilesetOperations } from "../../../src/tools";

import { SpecHelpers } from "../../SpecHelpers";

const SPECS_DATA_BASE_DIRECTORY = SpecHelpers.getSpecsDataBaseDirectory();
const INPUT_BASE_DIRECTORY = SPECS_DATA_BASE_DIRECTORY + "/implicitToExplicit/";
const OUTPUT_BASE_DIRECTORY =
  SPECS_DATA_BASE_DIRECTORY + "/output/implicitToExplicit/";
const overwrite = true;

describe("TilesetImplicitToExplicitConverter", function () {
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

  it("converts implicitMetadata into the explicit representation, retaining the metadata", async function () {
    const testDirectoryName = "implicitMetadata";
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
    // Content (0, 1) and (1, 0) are available
    const expectedContentUris = [
      "content/content_1__0_1.glb",
      "content/content_1__1_0.glb",
    ];
    expect(actualContentUris).toEqual(expectedContentUris);

    // A helper function for epsilon-equality for number arrays with jasmine
    function expectArraysCloseTo(actual: number[], expected: number[]) {
      expect(actual.length).toBe(expected.length);
      const precision = 5;
      actual.forEach((val, i) => {
        expect(val)
          .withContext(`at index ${i}`)
          .toBeCloseTo(expected[i], precision);
      });
    }
    const implicitRoot = tileset.root.children[0];
    const implicitChild0 = implicitRoot.children[0];
    const implicitChild1 = implicitRoot.children[1];

    // Extract the metadata from the implicit root, and compare
    // it to the metadata that is stored in the binary subtree
    const actualRoot = {
      examplePropertyA: implicitRoot.metadata.properties.examplePropertyA,
      examplePropertyB: implicitRoot.metadata.properties.examplePropertyB,
    };
    const expectedRoot = {
      examplePropertyA: 1.2,
      examplePropertyB: [
        0.5, -0.5, 0.0, 0.5, 0.0, 0.0, 0.0, 0.5, 0.0, 0.0, 0.0, 0.1,
      ],
    };
    expect(actualRoot.examplePropertyA).toBeCloseTo(
      expectedRoot.examplePropertyA
    );
    expectArraysCloseTo(
      actualRoot.examplePropertyB,
      expectedRoot.examplePropertyB
    );

    // Extract the metadata from the implicit child 0, and compare
    // it to the metadata that is stored in the binary subtree
    const actualChild0 = {
      examplePropertyA: implicitChild0.metadata.properties.examplePropertyA,
      examplePropertyB: implicitChild0.metadata.properties.examplePropertyB,
    };
    const expectedChild0 = {
      examplePropertyA: 2.3,
      examplePropertyB: [
        0.75, -0.25, 0.0, 0.25, 0.0, 0.0, 0.0, 0.25, 0.0, 0.0, 0.0, 0.2,
      ],
    };
    expect(actualChild0.examplePropertyA).toBeCloseTo(
      expectedChild0.examplePropertyA
    );
    expectArraysCloseTo(
      actualChild0.examplePropertyB,
      expectedChild0.examplePropertyB
    );

    // Extract the metadata from the implicit child 1, and compare
    // it to the metadata that is stored in the binary subtree
    const actualChild1 = {
      examplePropertyA: implicitChild1.metadata.properties.examplePropertyA,
      examplePropertyB: implicitChild1.metadata.properties.examplePropertyB,
    };
    const expectedChild1 = {
      examplePropertyA: 3.4,
      examplePropertyB: [
        0.25, -0.75, 0.0, 0.25, 0.0, 0.0, 0.0, 0.25, 0.0, 0.0, 0.0, 0.3,
      ],
    };
    expect(actualChild1.examplePropertyA).toBeCloseTo(
      expectedChild1.examplePropertyA
    );
    expectArraysCloseTo(
      actualChild1.examplePropertyB,
      expectedChild1.examplePropertyB
    );
  });
});
