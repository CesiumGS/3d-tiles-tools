import { TilesetInMemory } from "../../../src/tilesets";
import { TilesetSourceResourceResolver } from "../../../src/tilesets";

describe("TilesetSourceResourceResolver", function () {
  async function createResolver(): Promise<TilesetSourceResourceResolver> {
    const source = new TilesetInMemory();
    await source.begin("", true);
    await source.addEntry("tiles/example file.gltf", Buffer.from("payload"));
    await source.end();
    await source.open("");
    return new TilesetSourceResourceResolver("", source);
  }

  it("decodes percent-encoded URIs in resolveUri", async function () {
    const resolver = await createResolver();
    expect(resolver.resolveUri("tiles/example%20file.gltf")).toEqual(
      "tiles/example file.gltf"
    );
  });

  it("resolves data for percent-encoded URIs", async function () {
    const resolver = await createResolver();
    const data = await resolver.resolveData("tiles/example%20file.gltf");
    expect(data?.toString()).toEqual("payload");
  });

  it("resolves data for percent-encoded URIs after derive", async function () {
    const resolver = await createResolver();
    const derived = resolver.derive("tiles/");
    expect(derived.resolveUri("example%20file.gltf")).toEqual(
      "tiles/example file.gltf"
    );
    const data = await derived.resolveData("example%20file.gltf");
    expect(data?.toString()).toEqual("payload");
  });
});
