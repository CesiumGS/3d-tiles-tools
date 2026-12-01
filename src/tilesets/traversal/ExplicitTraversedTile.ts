import { ResourceResolver } from "../../base";

import { Tileset } from "../../structure";
import { Tile } from "../../structure";
import { Content } from "../../structure";
import { TileImplicitTiling } from "../../structure";
import { MetadataEntity } from "../../structure";
import { Schema } from "../../structure";

import { TraversedTile } from "./TraversedTile";
import { ExplicitTraversedTiles } from "./ExplicitTraversedTiles";
import { MetadataSemanticOverrides } from "./MetadataSemanticOverrides";

import { Tiles } from "../tilesets/Tiles";

import { Loggers } from "../../base";
const logger = Loggers.get("explicitTraversedTile");

/**
 * An implementation of a `TraversedTile` that reflects a tile
 * that actually appears as a JSON representation in the tileset.
 *
 * @internal
 */
export class ExplicitTraversedTile implements TraversedTile {
  /**
   * The parent tile, or `undefined` if this is the root
   */
  private readonly _parent: TraversedTile | undefined;

  /**
   * The `Tileset` that this tile belongs to
   */
  private readonly _tileset: Tileset;

  /**
   * The `Tile` object that this traversed tile was created for
   */
  private readonly _tile: Tile;

  /**
   * A JSON-path like path identifying this tile
   */
  private readonly _path: string;

  /**
   * The global level. This is the level starting at the
   * root of the tileset.
   */
  private readonly _level: number;

  /**
   * The metadata schema in the context of which this tile
   * is created. This is the schema that was obtained from
   * the `tileset.schema` or `tileset.schemaUri`. If this
   * is defined, it is assumed to be valid. If it is
   * undefined and a tile with metadata is encountered,
   * then an error will be thrown in `asTile`.
   */
  private readonly _schema: Schema | undefined;

  /**
   * The `ResourceResolver` that will resolve resources
   * that may be required if this is the root of an
   * implicit tileset (e.g. the subtree files).
   */
  private readonly _resourceResolver;

  /**
   * Workaround for the tilers issue behind
   * https://github.com/CesiumGS/cesium/issues/13195 :
   *
   * This indicates whether this tile has encountered an invalid
   * combination of it being an implicit tileset root (meaning
   * that its tile has an 'implicitTiling') and its tile
   * containing 'metadata', and the corresponding error message
   * was logged.
   */
  private _implicitRootMetadataWarningLogged = false;

  /**
   * Convenience function to create the root tile for a tile
   * traversal.
   *
   * @param tileset - The tileset itself
   * @param root - The root tile from the tileset
   * @param schema - The optional metadata schema
   * @param resourceResolver - The `ResourceResolver` for
   * external references (like subtree files)
   * @returns The root `TraversedTile`
   */
  static createRoot(
    tileset: Tileset,
    root: Tile,
    schema: Schema | undefined,
    resourceResolver: ResourceResolver
  ): TraversedTile {
    const traversedRoot = new ExplicitTraversedTile(
      tileset,
      root,
      "/root",
      0,
      undefined,
      schema,
      resourceResolver
    );
    return traversedRoot;
  }

  /**
   * Creates a new instance
   *
   * @param tileset - The tileset that this tile belongs to
   * @param tile - The `Tile` from the tileset JSON
   * @param path - A JSON-path-like string describing this tile
   * @param level - The level, referring to the root of the
   * traversal, starting at 0
   * @param parent - The optional parent tile
   * @param schema - The optional metadata schema
   * @param resourceResolver - The `ResourceResolver` for
   * external references (like subtree files)
   */
  constructor(
    tileset: Tileset,
    tile: Tile,
    path: string,
    level: number,
    parent: TraversedTile | undefined,
    schema: Schema | undefined,
    resourceResolver: ResourceResolver
  ) {
    this._tileset = tileset;
    this._tile = tile;
    this._path = path;
    this._level = level;
    this._parent = parent;
    this._schema = schema;
    this._resourceResolver = resourceResolver;
  }

  /**
   * Returns the `metadata` from the input JSON that defines the
   * `MetadataEntity` that is associated with this tile, or
   * `undefined` if the input did not contain a metadata entity.
   *
   * @returns The `MetadataEntity` object, or `undefined`
   */
  getMetadata(): MetadataEntity | undefined {
    return this._tile.metadata;
  }

  /**
   * Returns the `implicitTiling` from the input JSON that defines the
   * `TileImplicitTiling` that is associated with this tile, or
   * `undefined` if this tile does not define an implicit tiling.
   *
   * @returns The `TileImplicitTiling` object
   */
  getImplicitTiling(): TileImplicitTiling | undefined {
    return this._tile.implicitTiling;
  }

  /** {@inheritDoc TraversedTile.asRawTile} */
  asRawTile(): Tile {
    return this._tile;
  }

  /** {@inheritDoc TraversedTile.asFinalTile} */
  asFinalTile(): Tile {
    const tile = this._tile;

    const finalTile = {
      boundingVolume: tile.boundingVolume,
      viewerRequestVolume: tile.viewerRequestVolume,
      geometricError: tile.geometricError,
      refine: tile.refine,
      transform: tile.transform,
      children: tile.children,
      metadata: tile.metadata,
      implicitTiling: tile.implicitTiling,
      extensions: tile.extensions,
      extras: tile.extras,
    };
    Tiles.setContents(finalTile, this.getFinalContents());

    // Apply the semantic-based overrides from the metadata to
    // the final tile. If the tile is an implicit tileset root,
    // then it may not contain metadata. If it does, print a
    // warning (once).
    const schema = this._schema;
    if (schema) {
      if (finalTile.metadata && finalTile.implicitTiling) {
        if (!this._implicitRootMetadataWarningLogged) {
          logger.warn(
            "The root tile of an implicit tileset may not contain metadata - ignoring"
          );
          this._implicitRootMetadataWarningLogged = true;
        }
      } else {
        MetadataSemanticOverrides.applyExplicitTileMetadataSemanticOverrides(
          finalTile,
          schema
        );
      }
    }
    return finalTile;
  }

  /** {@inheritDoc TraversedTile.path} */
  get path(): string {
    return this._path;
  }

  /** {@inheritDoc TraversedTile.level} */
  get level(): number {
    return this._level;
  }

  /** {@inheritDoc TraversedTile.getParent} */
  getParent(): TraversedTile | undefined {
    return this._parent;
  }

  /** {@inheritDoc TraversedTile.getChildren} */
  async getChildren(): Promise<TraversedTile[]> {
    const implicitTiling = this._tile.implicitTiling;
    const schema = this._schema;
    if (implicitTiling) {
      const children = await ExplicitTraversedTiles.createTraversedChildren(
        this._tileset,
        implicitTiling,
        schema,
        this,
        this._resourceResolver
      );
      return children;
    }

    if (!this._tile.children) {
      return [];
    }
    const children = this._tile.children;
    const childLevel = this._level + 1;
    const traversedChildren: TraversedTile[] = [];
    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      const childPath = `${this.path}/children/${i}`;
      const traversedChild = new ExplicitTraversedTile(
        this._tileset,
        child,
        childPath,
        childLevel,
        this,
        this._schema,
        this._resourceResolver
      );
      traversedChildren.push(traversedChild);
    }
    return traversedChildren;
  }

  /** {@inheritDoc TraversedTile.getRawContents} */
  getRawContents(): Content[] {
    if (this._tile.content) {
      return [this._tile.content];
    }
    if (this._tile.contents) {
      return this._tile.contents;
    }
    return [];
  }

  /** {@inheritDoc TraversedTile.getFinalContents} */
  getFinalContents(): Content[] {
    const rawContents = this.getRawContents();
    const schema = this._schema;
    if (!schema) {
      return rawContents;
    }
    const finalContents: Content[] = [];
    for (let i = 0; i < rawContents.length; i++) {
      const rawContent = rawContents[i];
      const finalContent: Content = {
        boundingVolume: rawContent.boundingVolume,
        uri: rawContent.uri,
        metadata: rawContent.metadata,
        group: rawContent.group,
        extensions: rawContent.extensions,
        extras: rawContent.extras,
      };
      MetadataSemanticOverrides.applyExplicitContentMetadataSemanticOverrides(
        finalContent,
        schema
      );
      finalContents.push(finalContent);
    }
    return finalContents;
  }

  /** {@inheritDoc TraversedTile.getResourceResolver} */
  getResourceResolver(): ResourceResolver {
    return this._resourceResolver;
  }

  /** {@inheritDoc TraversedTile.isImplicitTilesetRoot} */
  isImplicitTilesetRoot(): boolean {
    return this._tile.implicitTiling !== undefined;
  }

  /** {@inheritDoc TraversedTile.getSubtreeUri} */
  getSubtreeUri(): string | undefined {
    return undefined;
  }

  /** {@inheritDoc TraversedTile.getTileset} */
  getTileset(): Tileset {
    return this._tileset;
  }

  /**
   * Creates a string representation of this tile.
   *
   * The exact format is not specified, but it will contain information
   * that is suitable for identifying this tile within a tile hierarchy.
   *
   * @returns The string
   */
  toString = (): string => {
    return `ExplicitTraversedTile[level=${this.level}, path=${this.path}]`;
  };
}
