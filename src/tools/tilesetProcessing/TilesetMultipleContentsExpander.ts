import { Content, Tileset } from "../../structure";
import { Tile } from "../../structure";
import { Schema } from "../../structure";

import { Tilesets } from "../../tilesets";
import { TilesetSource } from "../../tilesets";
import { TilesetSources } from "../../tilesets";
import { TilesetTarget } from "../../tilesets";
import { TilesetTargets } from "../../tilesets";
import { TraversedTile } from "../../tilesets";

import { BasicTilesetProcessor } from "./BasicTilesetProcessor";

import { Loggers } from "../../base";
const logger = Loggers.get("expandMultipleContents");

/**
 * A class for expanding all tiles that contain multiple 'contents'
 * into a set of tiles that each have a single 'content'.
 *
 * This is only applicable to tilesets that do not contain implicit
 * tiling. (Applying it to an implicit tileset would require
 * re-writing the 'subtree' binary files, each with a single
 * content availability information)
 *
 * For tilesets that contain implicit tiling, the
 * 'TilesetImplicitToExplicitConverter' has to be applied first.
 *
 * @internal
 */
export class TilesetMultipleContentsExpander {
  /**
   * Creates a new instance
   */
  constructor() {
    // Default constructor
  }

  /**
   * Expand all appearances of multiple 'contents' in the tiles of
   * the specified source tileset, and write the result to the
   * specified target.
   *
   * @param tilesetSourceName - The tileset source name
   * @param tilesetTargetName - The tileset target name
   * @param overwrite - Whether the target should be overwritten if
   * it already exists
   * @returns A promise that resolves when the process is finished
   * @throws TilesetError When the input could not be processed,
   * or when the output already exists and `overwrite` was `false`.
   */
  async expandMultipleContents(
    tilesetSourceName: string,
    tilesetTargetName: string,
    overwrite: boolean
  ): Promise<void> {
    const tilesetSourceJsonFileName =
      Tilesets.determineTilesetJsonFileName(tilesetSourceName);
    const tilesetTargetJsonFileName =
      Tilesets.determineTilesetJsonFileName(tilesetTargetName);
    const tilesetSource = await TilesetSources.createAndOpen(tilesetSourceName);
    const tilesetTarget = await TilesetTargets.createAndBegin(
      tilesetTargetName,
      overwrite
    );

    await this.expandData(
      tilesetSource,
      tilesetSourceJsonFileName,
      tilesetTarget,
      tilesetTargetJsonFileName
    );

    await tilesetSource.close();
    await tilesetTarget.end();
  }

  /**
   * Expand all appearances of multiple 'contents' in the tiles of
   * the given source tileset, and write the result to the
   * given target.
   *
   * The caller is responsible for calling `open` on the given
   * source and `begin` on the given target before calling this
   * method, and `close` on the source and `end` on the target
   * after calling this method.
   *
   * @param tilesetSource - The tileset source
   * @param tilesetSourceJsonFileName - The name of the top-level
   * tileset JSON file in the source
   * @param tilesetTarget - The tileset target
   * @param tilesetTargetJsonFileName - The name of the top-level
   * tileset JSON file in the target
   * @returns A promise that resolves when the process is finished
   * @throws TilesetError When the input could not be processed,
   * or when the output already exists and `overwrite` was `false`.
   */
  async expandData(
    tilesetSource: TilesetSource,
    tilesetSourceJsonFileName: string,
    tilesetTarget: TilesetTarget,
    tilesetTargetJsonFileName: string
  ): Promise<void> {
    const processExternalTilesets = false;
    const tilesetProcessor = new BasicTilesetProcessor(processExternalTilesets);
    await tilesetProcessor.beginData(
      tilesetSource,
      tilesetSourceJsonFileName,
      tilesetTarget,
      tilesetTargetJsonFileName
    );

    // Perform the conversion of the actual tileset object
    await tilesetProcessor.forTileset(
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      async (tileset: Tileset, schema: Schema | undefined) => {
        const targetTileset =
          await TilesetMultipleContentsExpander.expandTileset(
            tilesetProcessor,
            tileset
          );
        return targetTileset;
      }
    );
    await tilesetProcessor.end(false);
  }

  /**
   * Expand all appearances of multiple contents that appear in
   * the given tileset into tiles with single content objects.
   *
   * @param tilesetProcessor - The basic tileset processor
   * @param tileset - The tileset
   * @returns The resulting tileset. If the expanded tile hierarchy
   * could not be built, then an error message is printed and the
   * given tileset is returned.
   */
  static async expandTileset(
    tilesetProcessor: BasicTilesetProcessor,
    tileset: Tileset
  ): Promise<Tileset> {
    // Call the traversal function, and build the
    // expanded root from the traversed root.
    let expandedRoot: Tile | undefined;
    await tilesetProcessor.forEachTile(
      async (traversedTile: TraversedTile): Promise<boolean> => {
        expandedRoot = await TilesetMultipleContentsExpander.buildExpandedTiles(
          traversedTile
        );
        // The `buildExpandedTiles` function already traverses
        // all children - so stop the traversal here:
        return false;
      }
    );
    if (!expandedRoot) {
      logger.error("Could not create expanded root");
      return tileset;
    }

    // Create the target tileset, which is a copy of
    // the source tileset, but with the expanded root
    const targetTileset: Tileset = {
      asset: tileset.asset,
      properties: tileset.properties,
      schema: tileset.schema,
      schemaUri: tileset.schemaUri,
      statistics: tileset.statistics,
      groups: tileset.groups,
      metadata: tileset.metadata,
      geometricError: tileset.geometricError,
      root: expandedRoot,
      extensionsUsed: tileset.extensionsUsed,
      extensionsRequired: tileset.extensionsRequired,
    };
    return targetTileset;
  }

  /**
   * Creates a tile hierarchy from the given traversed tile
   * where each tile has at most a single 'content'.
   *
   * If the tile hierarchy contain implicit tiling, then an
   * error message is printed and 'undefined' is returned.
   *
   * @param traversedTile - The traversed tile
   * @returns A promise to the resulting `Tile` object, or 'undefined'
   * if the tile hierarchy contained implicit tiling
   */
  private static async buildExpandedTiles(
    traversedTile: TraversedTile
  ): Promise<Tile | undefined> {
    const expandedTile = traversedTile.asFinalTile();

    // If the traversed tile is the root of an implicit tileset,
    // print an error message and return 'undefined'
    if (traversedTile.isImplicitTilesetRoot()) {
      logger.error("Cannot expand multiple contents for implicit tilesets");
      return undefined;
    }

    // Build the children, recursively
    const expandedChildren: Tile[] = [];
    const children = await traversedTile.getChildren();
    for (const child of children) {
      const expandedChild =
        await TilesetMultipleContentsExpander.buildExpandedTiles(child);
      if (!expandedChild) {
        return undefined;
      }
      expandedChildren.push(expandedChild);
    }
    if (expandedChildren.length > 0) {
      expandedTile.children = expandedChildren;
    }
    TilesetMultipleContentsExpander.expandTileContents(expandedTile);
    return expandedTile;
  }

  /**
   * If the given tile has multiple 'contents', then convert these
   * contents into child tiles, with each having only one content.
   *
   * The child tiles will be shallow copies of the given tile,
   * except for its 'contents', 'transform', and 'children'.
   *
   * @param tile - The tile
   */
  private static expandTileContents(tile: Tile) {
    if (!tile.contents) {
      return;
    }
    const contents = tile.contents;
    delete tile.contents;
    if (!tile.children) {
      tile.children = [];
    }
    for (const content of contents) {
      const child = TilesetMultipleContentsExpander.createExpandedChild(
        tile,
        content
      );
      tile.children.push(child);
    }
    delete tile.implicitTiling;
  }

  /**
   * Create a shallow copy of the given tile that only has the
   * given content, omitting the 'contents', 'transform', and
   * 'children' of the given tile
   *
   * @param tile - The input tile
   * @param content - The content
   * @returns The child
   */
  private static createExpandedChild(tile: Tile, content: Content): Tile {
    const child = { ...tile };
    delete child.transform;
    delete child.children;
    delete child.contents;
    child.content = content;
    return child;
  }
}
