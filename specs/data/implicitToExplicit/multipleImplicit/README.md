A simple tileset that uses multiple implicit tilesets.

This is mainly intended for the `TilesetImplicitToExplicitConverter` specs.

The tileset has a root with two child tiles. Each child tile defines an
implicit tiling, consisting of a simple quadtree with two levels. 

In the first child, the contents (red rectangles) are available 
at (0, 0) and (0, 1) of level 1.

In the first child, the contents (green rectangles) are available 
at (1, 0) and (1, 1) of level 1.

The result will look like this:

![Screenshot](./screenshot.png)
