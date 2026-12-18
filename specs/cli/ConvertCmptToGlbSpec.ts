import fs from "fs";
import path from "path";

import { ToolsMain } from "../../src/cli/ToolsMain";
import { StructuralMetadataMerger, GltfUtilities } from "../../src/tools";

import { SpecHelpers } from "../SpecHelpers";

const input = "./specs/data/migration/input/Composite/Composite/composite.cmpt";
const golden =
  "./specs/data/migration/golden_gltf/Composite/Composite/composite.gltf";

const outputBase = "./specs/data/output/cli/";

const overwrite = true;

describe("The convertCmptToGlb command line operation", function () {
  beforeEach(function () {
    fs.mkdirSync(outputBase, { recursive: true });
    StructuralMetadataMerger.setMergedSchemaIdSuffix("SPEC_SCHEMA_ID_SUFFIX");
  });
  afterEach(function () {
    StructuralMetadataMerger.setMergedSchemaIdSuffix(undefined);
    SpecHelpers.forceDeleteDirectory(outputBase);
  });

  it("converts a CMPT file to a GLB matching the expected output", async function () {
    const output = path.join(outputBase, "composite.glb");
    await ToolsMain.convertCmptToGlb(input, output, overwrite);

    const outputBuffer = fs.readFileSync(output);
    const outputJsonBuffer = GltfUtilities.extractJsonFromGlb(outputBuffer);
    const outputJsonString = SpecHelpers.createJsonString(outputJsonBuffer);
    const goldenJsonString = SpecHelpers.createJsonString(
      fs.readFileSync(golden)
    );
    expect(outputJsonString).toEqual(goldenJsonString);
  });
});
