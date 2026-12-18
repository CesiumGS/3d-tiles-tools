import { TilesetConverter } from "../../../src/tools";
import { TilesetSources } from "../../../src/tilesets";

import { SpecHelpers } from "../../SpecHelpers";

const SPECS_DATA_BASE_DIRECTORY = SpecHelpers.getSpecsDataBaseDirectory();

const inputBaseDir = SPECS_DATA_BASE_DIRECTORY + "/convert/";
const outputBaseDir = SPECS_DATA_BASE_DIRECTORY + "/output/convert/";
const overwrite = true;

describe("TilesetConverter", function () {
  afterEach(function () {
    SpecHelpers.forceDeleteDirectory(
      SPECS_DATA_BASE_DIRECTORY + "/output/convert"
    );
  });

  it("converts basic directory to 3TZ", async function () {
    const input = inputBaseDir + "basic/";
    const output = outputBaseDir + "basic.3tz";
    const inputTilesetJsonFileName = undefined;
    await TilesetConverter.convert(
      input,
      inputTilesetJsonFileName,
      output,
      overwrite
    );
  });

  it("converts basic file to 3TZ", async function () {
    const input = inputBaseDir + "basic/tileset.json";
    const output = outputBaseDir + "basic.3tz";
    const inputTilesetJsonFileName = undefined;
    await TilesetConverter.convert(
      input,
      inputTilesetJsonFileName,
      output,
      overwrite
    );
  });

  it("converts basic file to other file", async function () {
    const input = inputBaseDir + "basic/tilesetA.json";
    const output = outputBaseDir + "basic/resultTilesetA.json";
    const inputTilesetJsonFileName = undefined;
    await TilesetConverter.convert(
      input,
      inputTilesetJsonFileName,
      output,
      overwrite
    );
  });

  it("fails for basic file to 3TZ when input tileset JSON file causes duplicate", async function () {
    const input = inputBaseDir + "basic/tilesetA.json";
    const output = outputBaseDir + "basic.3tz";
    const inputTilesetJsonFileName = undefined;
    await expectAsync(
      (async function () {
        await TilesetConverter.convert(
          input,
          inputTilesetJsonFileName,
          output,
          overwrite
        );
      })()
      //  ^ This () is important to really CALL the anonymous function
      // and return a promise.
    ).toBeRejectedWithError();
  });

  it("converts basic ZIP to directory", async function () {
    const input = inputBaseDir + "basic.zip";
    const output = outputBaseDir + "basic/";
    const inputTilesetJsonFileName = undefined;
    await TilesetConverter.convert(
      input,
      inputTilesetJsonFileName,
      output,
      overwrite
    );
  });

  it("converts basic ZIP to file when output tileset JSON file was given", async function () {
    const input = inputBaseDir + "basic.zip";
    const output = outputBaseDir + "basic/outputFromDefaultInput.json";
    const inputTilesetJsonFileName = undefined;
    await TilesetConverter.convert(
      input,
      inputTilesetJsonFileName,
      output,
      overwrite
    );
  });

  it("converts basic ZIP to directory when input and output tileset JSON file have been given", async function () {
    const input = inputBaseDir + "basic.zip";
    const output = outputBaseDir + "basic/outputFromGivenInput.json";
    const inputTilesetJsonFileName = "tileset.json";
    await TilesetConverter.convert(
      input,
      inputTilesetJsonFileName,
      output,
      overwrite
    );
  });

  it("fails for basic ZIP to file when input tileset JSON file was not found", async function () {
    const input = inputBaseDir + "basic.zip";
    const output = outputBaseDir + "basic/tileset.json";
    const inputTilesetJsonFileName = "nonExistentTileset.json";
    await expectAsync(
      (async function () {
        await TilesetConverter.convert(
          input,
          inputTilesetJsonFileName,
          output,
          overwrite
        );
      })()
      //  ^ This () is important to really CALL the anonymous function
      // and return a promise.
    ).toBeRejectedWithError();
  });

  it("fails for ambiguous directory to 3TZ", async function () {
    const input = inputBaseDir + "ambiguous/";
    const output = outputBaseDir + "ambiguous.3tz";
    const inputTilesetJsonFileName = undefined;
    await expectAsync(
      (async function () {
        await TilesetConverter.convert(
          input,
          inputTilesetJsonFileName,
          output,
          overwrite
        );
      })()
      //  ^ This () is important to really CALL the anonymous function
      // and return a promise.
    ).toBeRejectedWithError();
  });

  it("converts ambiguous directory to 3TZ when input was the full tileset JSON file", async function () {
    const input = inputBaseDir + "ambiguous/tilesetA.json";
    const output = outputBaseDir + "ambiguous.3tz";
    const inputTilesetJsonFileName = undefined;
    await TilesetConverter.convert(
      input,
      inputTilesetJsonFileName,
      output,
      overwrite
    );
  });

  it("converts ambiguous directory to 3TZ when input tileset JSON file was given explicitly", async function () {
    const input = inputBaseDir + "ambiguous/";
    const output = outputBaseDir + "ambiguous.3tz";
    const inputTilesetJsonFileName = "tilesetA.json";
    await TilesetConverter.convert(
      input,
      inputTilesetJsonFileName,
      output,
      overwrite
    );
  });

  it("fails for ambiguous ZIP to directory", async function () {
    const input = inputBaseDir + "ambiguous.zip";
    const output = outputBaseDir + "ambiguous/";
    const inputTilesetJsonFileName = undefined;
    await expectAsync(
      (async function () {
        await TilesetConverter.convert(
          input,
          inputTilesetJsonFileName,
          output,
          overwrite
        );
      })()
      //  ^ This () is important to really CALL the anonymous function
      // and return a promise.
    ).toBeRejectedWithError();
  });

  it("fails for ambiguous ZIP to file", async function () {
    const input = inputBaseDir + "ambiguous.zip";
    const output = outputBaseDir + "ambiguous/tileset.json";
    const inputTilesetJsonFileName = undefined;
    await expectAsync(
      (async function () {
        await TilesetConverter.convert(
          input,
          inputTilesetJsonFileName,
          output,
          overwrite
        );
      })()
      //  ^ This () is important to really CALL the anonymous function
      // and return a promise.
    ).toBeRejectedWithError();
  });

  it("converts ambiguous ZIP to file when input tileset JSON file was given explicitly", async function () {
    const input = inputBaseDir + "ambiguous.zip";
    const output = outputBaseDir + "ambiguous/tileset.json";
    const inputTilesetJsonFileName = "tilesetA.json";
    await TilesetConverter.convert(
      input,
      inputTilesetJsonFileName,
      output,
      overwrite
    );
  });

  it("fails for ambiguous ZIP to 3TZ", async function () {
    const input = inputBaseDir + "ambiguous.zip";
    const output = outputBaseDir + "ambiguous.3tz";
    const inputTilesetJsonFileName = undefined;
    await expectAsync(
      (async function () {
        await TilesetConverter.convert(
          input,
          inputTilesetJsonFileName,
          output,
          overwrite
        );
      })()
      //  ^ This () is important to really CALL the anonymous function
      // and return a promise.
    ).toBeRejectedWithError();
  });

  it("converts ambiguous ZIP to 3TZ when input tileset JSON file was given explicitly", async function () {
    const input = inputBaseDir + "ambiguous.zip";
    const output = outputBaseDir + "ambiguous.3tz";
    const inputTilesetJsonFileName = "tilesetA.json";
    await TilesetConverter.convert(
      input,
      inputTilesetJsonFileName,
      output,
      overwrite
    );
  });

  it("reports the URIs that refer to locations outside of the input", async function () {
    const tilesetSource = await TilesetSources.createAndOpen(
      inputBaseDir + "outside/tiles/"
    );
    try {
      const unresolvedUris = await TilesetConverter.checkReferencedUris(
        tilesetSource,
        "tileset.json"
      );
      expect(unresolvedUris).toEqual([
        "../models/a.b3dm",
        "missing.b3dm",
        "../../models/b.b3dm",
      ]);
    } finally {
      await tilesetSource.close();
    }
  });

  it("reports template URIs that refer to locations outside of the input", async function () {
    const tilesetSource = await TilesetSources.createAndOpen(
      inputBaseDir + "outside/tiles/"
    );
    try {
      const unresolvedUris = await TilesetConverter.checkReferencedUris(
        tilesetSource,
        "implicit.json"
      );
      expect(unresolvedUris).toEqual(["../content/{level}/{x}/{y}/{z}.glb"]);
    } finally {
      await tilesetSource.close();
    }
  });

  it("reports no URIs for a tileset with external tilesets that are all part of the input", async function () {
    const tilesetSource = await TilesetSources.createAndOpen(
      SPECS_DATA_BASE_DIRECTORY + "/TilesetOfTilesetsWithUris/"
    );
    try {
      const unresolvedUris = await TilesetConverter.checkReferencedUris(
        tilesetSource,
        "tileset.json"
      );
      expect(unresolvedUris).toEqual([]);
    } finally {
      await tilesetSource.close();
    }
  });

  it("converts file with references outside of the input to 3TZ and does not include the outside content", async function () {
    const input = inputBaseDir + "outside/tiles/tileset.json";
    const output = outputBaseDir + "outside.3tz";
    const inputTilesetJsonFileName = undefined;
    await TilesetConverter.convert(
      input,
      inputTilesetJsonFileName,
      output,
      overwrite
    );
    const tilesetSource = await TilesetSources.createAndOpen(output);
    try {
      const keys: string[] = [];
      for await (const key of await tilesetSource.getKeys()) {
        keys.push(key);
      }
      keys.sort();
      expect(keys).toEqual([
        "external/inside.b3dm",
        "external/tileset.json",
        "implicit.json",
        "inside.b3dm",
        "tileset.json",
      ]);
    } finally {
      await tilesetSource.close();
    }
  });
});
