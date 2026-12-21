import zlib from "zlib";

import { TilesetSource3tz } from "../../../src/tilesets";
import { ArchiveFunctions3tz } from "../../../src/tilesets/packages/ArchiveFunctions3tz";
import { TilesetError } from "../../../src/tilesets/tilesetData/TilesetError";

import { SpecHelpers } from "../../SpecHelpers";

const SPECS_DATA_BASE_DIRECTORY = SpecHelpers.getSpecsDataBaseDirectory();

describe("TilesetSource3tz", function () {
  it("works with a valid package", async function () {
    const tilesetSource = new TilesetSource3tz();
    await tilesetSource.open(SPECS_DATA_BASE_DIRECTORY + "/packages/valid.3tz");
    await tilesetSource.close();
  });
  it("works with a valid small package", async function () {
    const tilesetSource = new TilesetSource3tz();
    await tilesetSource.open(
      SPECS_DATA_BASE_DIRECTORY + "/packages/validSmall.3tz"
    );
    await tilesetSource.close();
  });
  it("works with a valid package that has extra bytes in ZIP headers", async function () {
    const tilesetSource = new TilesetSource3tz();
    await tilesetSource.open(
      SPECS_DATA_BASE_DIRECTORY +
        "/packages/validWith64byteExtrasInZipFileHeader.3tz"
    );
    await tilesetSource.close();
  });
  it("decompresses Zstandard-compressed entries", async function () {
    const tilesetSource = new TilesetSource3tz();
    await tilesetSource.open(SPECS_DATA_BASE_DIRECTORY + "/packages/valid.3tz");
    const plain = Buffer.from("zstd-compressed 3TZ content");
    const compressed = zlib.zstdCompressSync(plain);
    const spy = spyOn(ArchiveFunctions3tz, "readEntry").and.returnValue({
      compression_method: 93,
      data: compressed,
    });
    try {
      const value = await tilesetSource.getValue("content.glb");
      expect(value).toEqual(plain);
    } finally {
      spy.and.callThrough();
      await tilesetSource.close();
    }
  });
  it("rejects unsupported ZIP compression methods", async function () {
    const tilesetSource = new TilesetSource3tz();
    await tilesetSource.open(SPECS_DATA_BASE_DIRECTORY + "/packages/valid.3tz");
    const spy = spyOn(ArchiveFunctions3tz, "readEntry").and.returnValue({
      compression_method: 99,
      data: Buffer.from("data"),
    });
    try {
      await expectAsync(tilesetSource.getValue("content.glb")).toBeRejectedWithError(
        TilesetError
      );
    } finally {
      spy.and.callThrough();
      await tilesetSource.close();
    }
  });
});
