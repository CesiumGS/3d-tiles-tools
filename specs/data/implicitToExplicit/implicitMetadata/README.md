# Implicit Metadata

A small test tileset that stores tile metadata in the subtree file
of an implicit tileset.

The metadata schema consists of a single class `exampleClassA` with
the following properties:

- `examplePropertyA`: A `SCALAR` property with component type `FLOAT32`
- `examplePropertyB`: A `SCALAR` property with component type `FLOAT32`
  that is a 12-element array, with the `TILE_BOUNDING_BOX` semantic

With the given semantic, the second property is supposed to override
the tile bounding volume that is otherwise derived from the bounding
volume of the implicit tileset root.

The implicit tiling is a `QUADTREE` with 2 levels. The _contents_
are available at (level 1, (0,1)) and (level 1, (1, 0)). The 
_tiles_ are available at the same coordinates, which implies
that the root tile (level 0, (0,0)) is also available.

The `tileMetadata` of the subtree stores the following data:

- For `examplePropertyA`: `[ 1.2, 2.3, 3.4 ]`
- For `examplePropertyB`: 
```        
  0.5,  -0.5,  0.0, 0.5,  0.0, 0.0, 0.0, 0.5,  0.0, 0.0, 0.0, 0.1,
  0.75, -0.25, 0.0, 0.25, 0.0, 0.0, 0.0, 0.25, 0.0, 0.0, 0.0, 0.2,
  0.25, -0.75, 0.0, 0.25, 0.0, 0.0, 0.0, 0.25, 0.0, 0.0, 0.0, 0.3
```
The values of `examplePropertyB` are the tile bounding boxes, 
overriding the derived bounding boxes with ones that have a larger
height. 

The following is a short screencap of rendering this tileset in CesiumJS:

![ImplicitMetadata](ImplicitMetadata.gif)


