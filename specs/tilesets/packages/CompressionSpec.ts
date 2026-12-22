import { Compression } from "src";

function createTestBuffer() {
  const buffer = Buffer.alloc(256);
  for (let i = 0; i < 256; i++) {
    buffer[i] = i;
  }
  return buffer;
}

describe("Compression", function () {
  it("roundtrips GZIP", function () {
    const expected = createTestBuffer();
    const compressed = Compression.compressGzip(expected, 6);
    const actual = Compression.uncompressGzip(compressed);
    expect(expected.equals(actual)).toBeTrue();
  });
  it("roundtrips ZLIB", function () {
    const expected = createTestBuffer();
    const compressed = Compression.compressZlib(expected, 6);
    const actual = Compression.uncompressZlib(compressed);
    expect(expected.equals(actual)).toBeTrue();
  });
  it("roundtrips ZSTD", function () {
    const expected = createTestBuffer();
    const compressed = Compression.compressZstd(expected, 6);
    const actual = Compression.uncompressZstd(compressed);
    expect(expected.equals(actual)).toBeTrue();
  });
  it("roundtrips DEFLATE", function () {
    const expected = createTestBuffer();
    const compressed = Compression.compressDeflate(expected, 6);
    const actual = Compression.uncompressDeflate(compressed);
    expect(expected.equals(actual)).toBeTrue();
  });

  it("detects GZIP", function () {
    const expected = createTestBuffer();
    const compressed = Compression.compressGzip(expected, 6);
    const actual = Compression.uncompressOptional(compressed);
    expect(expected.equals(actual)).toBeTrue();
  });
  it("detects ZLIB", function () {
    const expected = createTestBuffer();
    const compressed = Compression.compressZlib(expected, 6);
    const actual = Compression.uncompressOptional(compressed);
    expect(expected.equals(actual)).toBeTrue();
  });
  it("detects ZSTD", function () {
    const expected = createTestBuffer();
    const compressed = Compression.compressZstd(expected, 6);
    const actual = Compression.uncompressOptional(compressed);
    expect(expected.equals(actual)).toBeTrue();
  });
});
