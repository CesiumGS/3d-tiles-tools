import { Buffers } from "../../../src/base";

describe("Buffer::getUnicodeBOMDescription", function () {
  it("describes a UTF-8 BOM", function () {
    expect(Buffers.getUnicodeBOMDescription(Buffer.from([0xef, 0xbb, 0xbf, 0x7b]))).toBe(
      "UTF-8 (EF BB BF)"
    );
  });
  it("describes a UTF-16 BE BOM", function () {
    expect(Buffers.getUnicodeBOMDescription(Buffer.from([0xfe, 0xff, 0x00, 0x7b]))).toBe(
      "UTF-16 BE (FE FF)"
    );
  });
  it("describes a UTF-16 LE BOM", function () {
    expect(Buffers.getUnicodeBOMDescription(Buffer.from([0xff, 0xfe, 0x7b, 0x00]))).toBe(
      "UTF-16 LE (FF FE)"
    );
  });
  it("describes a UTF-32 BE BOM", function () {
    expect(
      Buffers.getUnicodeBOMDescription(Buffer.from([0x00, 0x00, 0xfe, 0xff, 0x00, 0x00, 0x00, 0x7b]))
    ).toBe("UTF-32 BE (00 00 FE FF)");
  });
  it("describes a UTF-32 LE BOM", function () {
    expect(
      Buffers.getUnicodeBOMDescription(Buffer.from([0xff, 0xfe, 0x00, 0x00, 0x7b, 0x00, 0x00, 0x00]))
    ).toBe("UTF-32 LE (FF FE 00 00)");
  });
  it("returns undefined without a BOM", function () {
    expect(Buffers.getUnicodeBOMDescription(Buffer.from([0x7b, 0x7d]))).toBeUndefined();
  });
});
