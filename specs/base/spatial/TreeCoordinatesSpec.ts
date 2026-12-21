import { OctreeCoordinates } from "../../../src/base";
import { QuadtreeCoordinates } from "../../../src/base";
import { Quadtrees } from "../../../src/base";
import { Octrees } from "../../../src/base";

describe("TreeCoordinates", function () {
  it("allows iterating over the quadtree children multiple times", function () {
    const root = new QuadtreeCoordinates(0, 0, 0);
    const children = root.children();
    const childrenA = [...children].map((c) => c.toArray());
    const childrenB = [...children].map((c) => c.toArray());
    expect(childrenA).toEqual(childrenB);
  });

  it("allows iterating over the octree children multiple times", function () {
    const root = new OctreeCoordinates(0, 0, 0, 0);
    const children = root.children();
    const childrenA = [...children].map((c) => c.toArray());
    const childrenB = [...children].map((c) => c.toArray());
    expect(childrenA).toEqual(childrenB);
  });

  it("allows iterating over the quadtree descendants multiple times", function () {
    const root = new QuadtreeCoordinates(0, 0, 0);
    const descendants = root.descendants(2, true);
    const descendantsA = [...descendants].map((c) => c.toArray());
    const descendantsB = [...descendants].map((c) => c.toArray());
    expect(descendantsA).toEqual(descendantsB);
  });

  it("allows iterating over the octree descendants multiple times", function () {
    const root = new OctreeCoordinates(0, 0, 0, 0);
    const descendants = root.descendants(2, true);
    const descendantsA = [...descendants].map((c) => c.toArray());
    const descendantsB = [...descendants].map((c) => c.toArray());
    expect(descendantsA).toEqual(descendantsB);
  });
  it("computes quadtree node counts without 32-bit overflow", function () {
    expect(Quadtrees.computeNumberOfNodesForLevels(0)).toEqual(0);
    expect(Quadtrees.computeNumberOfNodesForLevels(1)).toEqual(1);
    expect(Quadtrees.computeNumberOfNodesForLevels(15)).toEqual((4 ** 15 - 1) / 3);
    expect(Quadtrees.computeNumberOfNodesForLevels(16)).toEqual((4 ** 16 - 1) / 3);
  });

  it("computes octree node counts without 32-bit overflow", function () {
    expect(Octrees.computeNumberOfNodesForLevels(0)).toEqual(0);
    expect(Octrees.computeNumberOfNodesForLevels(1)).toEqual(1);
    expect(Octrees.computeNumberOfNodesForLevels(10)).toEqual((8 ** 10 - 1) / 7);
  });

  it("computes the index of quadtree coordinates at level 16", function () {
    const c = new QuadtreeCoordinates(16, 65535, 65535);
    expect(c.toIndex()).toEqual((4 ** 16 - 1) / 3 + 0xffffffff);
  });
});
