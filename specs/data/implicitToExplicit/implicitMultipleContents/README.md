A simple tileset that uses implicit tiling with multiple contents. 

This is mainly intended for the `TilesetImplicitToExplicitConverter` specs.

The implicit tiling is a simple quadtree with two levels. The root 
defines three template URIs:

- `content/content0_{level}__{x}_{y}.glb`
- `content/content1_{level}__{x}_{y}.glb`
- `content/content2_{level}__{x}_{y}.glb`

The subtree file defines three content availability bitstreams:

- Content 0, 1, and 2 are available at level 1, cell (0, 0)
- Content 0 (red) is also available at level 1, cell (0, 1)
- Content 1 (green) is also available at level 1, cell (1, 0)
- Content 2 (blue) is also available at level 1, cell (1, 1)

The result will look like this:

![Screenshot](./screenshot.png)
