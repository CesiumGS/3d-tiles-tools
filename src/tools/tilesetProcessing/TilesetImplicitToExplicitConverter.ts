import { ContentDataTypes } from "../../base";

import { Tileset } from "../../structure";
import { Tile } from "../../structure";
import { Schema } from "../../structure";

import { Tilesets } from "../../tilesets";
import { TilesetSource } from "../../tilesets";
import { TilesetSources } from "../../tilesets";
import { TilesetTarget } from "../../tilesets";
import { TilesetTargets } from "../../tilesets";
import { TilesetEntry } from "../../tilesets";
import { TraversedTile } from "../../tilesets";

import { BasicTilesetProcessor } from "./BasicTilesetProcessor";

import { Loggers } from "../../base";
const logger = Loggers.get("implicitToExplicit");

/**
 * A class for converting all appearances of implicit tilesets in a given
 * tileset into an explicit tile hierarchy.
 *
 * @internal
 */
export class TilesetImplicitToExplicitConverter {
  /**
   * Creates a new instance
   */
  constructor() {
    // Default constructor
  }

  /**
   * Convert all appearances of implicit tilesets in the specified
   * source tileset into an explicit tile hierarchy, and write
   * the result to the specified target.
   *
   * @param tilesetSourceName - The tileset source name
   * @param tilesetTargetName - The tileset target name
   * @param overwrite - Whether the target should be overwritten if
   * it already exists
   * @returns A promise that resolves when the process is finished
   * @throws TilesetError When the input could not be processed,
   * or when the output already exists and `overwrite` was `false`.
   */
  async convertImplicitToExplicit(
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

    await this.convertData(
      tilesetSource,
      tilesetSourceJsonFileName,
      tilesetTarget,
      tilesetTargetJsonFileName
    );

    await tilesetSource.close();
    await tilesetTarget.end();
  }

  /**
   * Convert all appearances of implicit tilesets in the given
   * source tileset into an explicit tile hierarchy, and write
   * the result to the given target.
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
  async convertData(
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
          await TilesetImplicitToExplicitConverter.convertTileset(
            tilesetProcessor,
            tileset
          );
        return targetTileset;
      }
    );
    // Process all entries: When their type is CONTENT_TYPE_SUBT,
    // then they are omitted in the output.
    await tilesetProcessor.processAllEntries(
      async (
        sourceEntry: TilesetEntry,
        type: string | undefined
      ): Promise<TilesetEntry | undefined> => {
        if (type === ContentDataTypes.CONTENT_TYPE_SUBT) {
          return undefined;
        }
        return sourceEntry;
      }
    );

    await tilesetProcessor.end(false);
  }

  /**
   * Convert the implicit tilesets that appear in the given tileset into
   * explicit tile hierarchies.
   *
   * @param tilesetProcessor - The basic tileset processor
   * @param tileset - The tileset
   * @returns The resulting tileset. If the explicit tile hierarchy
   * could not be built, then an error message is printed and the
   * given tileset is returned.
   */
  static async convertTileset(
    tilesetProcessor: BasicTilesetProcessor,
    tileset: Tileset
  ): Promise<Tileset> {
    // Call the traversal function, and build the
    // explicit root from the traversed root.
    let explicitRoot: Tile | undefined;
    await tilesetProcessor.forEachTile(
      async (traversedTile: TraversedTile): Promise<boolean> => {
        explicitRoot =
          await TilesetImplicitToExplicitConverter.buildExplicitHierarchy(
            traversedTile
          );
        // The `buildExplicitHierarchy` function already traverses
        // all children - so stop the traversal here:
        return false;
      }
    );
    if (!explicitRoot) {
      logger.error("Could not create explicit root");
      return tileset;
    }

    // Create the target tileset, which is a copy of
    // the source tileset, but with the explicit root
    const targetTileset: Tileset = {
      asset: tileset.asset,
      properties: tileset.properties,
      schema: tileset.schema,
      schemaUri: tileset.schemaUri,
      statistics: tileset.statistics,
      groups: tileset.groups,
      metadata: tileset.metadata,
      geometricError: tileset.geometricError,
      root: explicitRoot,
      extensionsUsed: tileset.extensionsUsed,
      extensionsRequired: tileset.extensionsRequired,
    };
    return targetTileset;
  }

  /**
   * Creates an explicit hierarchy of `Tile` objects from the
   * given traversed tile.
   *
   * @param traversedTile - The traversed tile
   * @returns A promise to the explicit `Tile` object
   */
  private static async buildExplicitHierarchy(
    traversedTile: TraversedTile
  ): Promise<Tile> {
    const explicitTile = traversedTile.asFinalTile();

    // For the root of implicit tilesets, remove the implicitTiling
    // and contents (which contains the template URI)
    if (traversedTile.isImplicitTilesetRoot()) {
      delete explicitTile.implicitTiling;
      delete explicitTile.content;
      delete explicitTile.contents;
    }

    // Build the explicit children, recursively
    const explicitChildren: Tile[] = [];
    const children = await traversedTile.getChildren();
    for (const child of children) {
      const explicitChild =
        await TilesetImplicitToExplicitConverter.buildExplicitHierarchy(child);
      explicitChildren.push(explicitChild);
    }
    if (explicitChildren.length > 0) {
      explicitTile.children = explicitChildren;
    }
    return explicitTile;
  }
}
