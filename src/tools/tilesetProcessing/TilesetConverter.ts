import path from "path";

import { Paths } from "../../base";
import { Uris } from "../../base";

import { Tile } from "../../structure";
import { Tileset } from "../../structure";

import { TilesetSource } from "../../tilesets";
import { TilesetSources } from "../../tilesets";
import { TilesetTarget } from "../../tilesets";
import { TilesetTargets } from "../../tilesets";
import { TilesetError } from "../../tilesets";
import { Tilesets } from "../../tilesets";
import { ZipToPackage } from "../../tilesets";
import { Tiles } from "../../tilesets";

import { Loggers } from "../../base";
const logger = Loggers.get("tilesetProcessing");

/**
 * Methods for converting tilesets between different storage formats.
 * (i.e. the file system, or 3D Tiles archives/packages).
 *
 * @internal
 */
export class TilesetConverter {
  /**
   * Convert a source tileset to a target tileset.
   *
   * The source and target names can be
   * - The path to a tileset JSON file
   * - A directory that contains a `tileset.json` file
   * - A 3D Tiles package (with `.3tz` or `.3dtiles` extension)
   *
   * Package files are required to contain a `tileset.json` file for the
   * top-level tileset. When the source was a specific tileset JSON file,
   * then this file will be renamed to `tileset.json` if necessary for
   * writing it into a package (and if this causes a duplicate entry, then
   * an error will be thrown). Otherwise, it is expected that the source
   * contains a file that matches the required file for the output.
   *
   * @param tilesetSource - The tileset source
   * @param tilesetSourceJsonFileName - The name of the tileset JSON file
   * in the source
   * @param tilesetTarget - The tileset target
   * @param tilesetTargetJsonFileName - The name of the tileset JSON file
   * in the target
   * @returns A promise that resolves when the process is finished
   * @throws TilesetError If the requirements for the tileset JSON
   * file names (stated above) are not met.
   */
  static async convert(
    tilesetSourceName: string,
    tilesetSourceJsonFileName: string | undefined,
    tilesetTargetName: string,
    overwrite: boolean
  ) {
    const inputExtension = path.extname(tilesetSourceName).toLowerCase();
    if (inputExtension === ".zip") {
      if (tilesetSourceJsonFileName === undefined) {
        tilesetSourceJsonFileName =
          Tilesets.determineTilesetJsonFileName(tilesetSourceName);
      }
      await ZipToPackage.convert(
        tilesetSourceName,
        tilesetSourceJsonFileName,
        tilesetTargetName,
        overwrite
      );
      return;
    }
    if (tilesetSourceJsonFileName === undefined) {
      tilesetSourceJsonFileName =
        Tilesets.determineTilesetJsonFileName(tilesetSourceName);
    }
    const tilesetTargetJsonFileName =
      Tilesets.determineTilesetJsonFileName(tilesetTargetName);
    const tilesetSource = await TilesetSources.createAndOpen(tilesetSourceName);
    const tilesetTarget = await TilesetTargets.createAndBegin(
      tilesetTargetName,
      overwrite
    );

    try {
      await TilesetConverter.convertData(
        tilesetSource,
        tilesetSourceJsonFileName,
        tilesetTarget,
        tilesetTargetJsonFileName
      );
    } finally {
      await tilesetSource.close();
      await tilesetTarget.end();
    }
  }

  /**
   * Convert a source tileset to a target tileset.
   *
   * The specified source JSON file name will be assumed to be the
   * top-level tileset JSON file. It will be written into the
   * specified target JSON file. If this causes a duplicate entry, then
   * an error will be thrown.
   *
   * The caller is responsible for calling `open` on the given
   * source and `begin` on the given target before calling this
   * method, and `close` on the source and `end` on the target
   * after calling this method.
   *
   * After the conversion, this method prints a warning for each
   * URI in the tileset JSON that can not be resolved in the target.
   * See `checkReferencedUris` for details.
   *
   * @param tilesetSource - The tileset source
   * @param tilesetSourceJsonFileName - The name of the tileset JSON file
   * in the source
   * @param tilesetTarget - The tileset target
   * @param tilesetTargetJsonFileName - The name of the tileset JSON file
   * in the target
   * @returns A promise that resolves when the process is finished
   * @throws TilesetError If the requirements for the tileset JSON
   * file names (stated above) are not met.
   */
  static async convertData(
    tilesetSource: TilesetSource,
    tilesetSourceJsonFileName: string,
    tilesetTarget: TilesetTarget,
    tilesetTargetJsonFileName: string
  ): Promise<void> {
    const keys = await tilesetSource.getKeys();

    // This could be much shorter, but has to handle the case
    // that the source or target JSON file names do not match the
    // default/recommended case of being called `tileset.json`. It
    // has to keep track of whether the designated source name was
    // found, and the target that it may have been renamed to, and
    // keep track of whether this renaming caused a duplicate (e.g.
    // when the input contained `example.json` and `tileset.json`,
    // but `example.json` was said to be the top-level name in the
    // source and should be stored as `tileset.json` in the target)
    let tilesetSourceJsonFileNameWasFound = false;
    let causedDuplicate = false;
    const sourceKeys = new Set<string>();
    for await (const key of keys) {
      const content = await tilesetSource.getValue(key);
      if (content) {
        sourceKeys.add(key);
        if (key === tilesetSourceJsonFileName) {
          tilesetSourceJsonFileNameWasFound = true;
          if (tilesetSourceJsonFileName !== tilesetTargetJsonFileName) {
            logger.debug(
              `Storing ${tilesetSourceJsonFileName} from source` +
                `as ${tilesetTargetJsonFileName} in target`
            );
          }
          await tilesetTarget.addEntry(tilesetTargetJsonFileName, content);
        } else {
          if (key === tilesetTargetJsonFileName) {
            causedDuplicate = true;
          }
          await tilesetTarget.addEntry(key, content);
        }
      }
    }
    if (!tilesetSourceJsonFileNameWasFound) {
      throw new TilesetError(
        `File ${tilesetSourceJsonFileName} was not found in source`
      );
    }
    if (causedDuplicate) {
      throw new TilesetError(
        `The input tileset JSON file name ${tilesetSourceJsonFileName} ` +
          `becomes ${tilesetTargetJsonFileName} in the output, ` +
          `causing a duplicate entry`
      );
    }
    await TilesetConverter.checkReferencedUris(
      tilesetSource,
      tilesetSourceJsonFileName,
      sourceKeys
    );
  }

  /**
   * Check whether the URIs that are referenced by the specified
   * tileset JSON file can be resolved to entries of the given
   * tileset source.
   *
   * The conversion only copies the entries of the tileset source.
   * A URI that points to a location outside of the source (for
   * example, `../models/example.glb`) or to an entry that does not
   * exist in the source will not be resolvable in the conversion
   * output. This method prints a warning for each such URI, and
   * returns these URIs.
   *
   * The URIs that are checked are the content URIs of all explicit
   * tiles, the `schemaUri` of the tileset, and the content- and
   * subtree template URIs of implicit tiling roots. For template
   * URIs, only the check for locations outside of the source is
   * performed. External tilesets that are found in the source are
   * checked recursively.
   *
   * This method never reads data from locations outside of
   * the tileset source.
   *
   * @param tilesetSource - The tileset source
   * @param tilesetSourceJsonFileName - The name of the tileset JSON
   * file in the source
   * @param sourceKeys - The keys of the tileset source. If this is
   * `undefined`, then the keys will be obtained from the source.
   * @returns A promise to the URIs that could not be resolved
   */
  static async checkReferencedUris(
    tilesetSource: TilesetSource,
    tilesetSourceJsonFileName: string,
    sourceKeys?: Set<string>
  ): Promise<string[]> {
    if (!sourceKeys) {
      sourceKeys = new Set<string>();
      for await (const key of await tilesetSource.getKeys()) {
        sourceKeys.add(key);
      }
    }
    const unresolvedUris: string[] = [];
    const visitedTilesetJsonKeys = new Set<string>();
    await TilesetConverter.checkReferencedUrisInternal(
      tilesetSource,
      tilesetSourceJsonFileName,
      sourceKeys,
      visitedTilesetJsonKeys,
      unresolvedUris
    );
    return unresolvedUris;
  }

  /**
   * Internal method for `checkReferencedUris`, called recursively
   * for external tilesets.
   *
   * @param tilesetSource - The tileset source
   * @param tilesetJsonKey - The key of the tileset JSON in the source
   * @param sourceKeys - The keys of the tileset source
   * @param visitedTilesetJsonKeys - The keys of the tileset JSON files
   * that have already been checked
   * @param unresolvedUris - The array that receives the URIs that
   * could not be resolved
   */
  private static async checkReferencedUrisInternal(
    tilesetSource: TilesetSource,
    tilesetJsonKey: string,
    sourceKeys: Set<string>,
    visitedTilesetJsonKeys: Set<string>,
    unresolvedUris: string[]
  ): Promise<void> {
    if (visitedTilesetJsonKeys.has(tilesetJsonKey)) {
      return;
    }
    visitedTilesetJsonKeys.add(tilesetJsonKey);

    const tilesetJsonBuffer = await tilesetSource.getValue(tilesetJsonKey);
    if (!tilesetJsonBuffer) {
      return;
    }
    let tileset: Tileset;
    try {
      tileset = JSON.parse(tilesetJsonBuffer.toString()) as Tileset;
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (error) {
      logger.debug(`Could not parse ${tilesetJsonKey}, skipping URI check`);
      return;
    }
    if (!tileset.root) {
      return;
    }
    const baseDirectory = path.posix.dirname(tilesetJsonKey);

    // Returns the source key for the given URI, or `undefined` if the
    // URI does not refer to an entry in the source (i.e. it is a
    // data URI or an absolute URI)
    const resolve = (uri: string): string | undefined => {
      if (Uris.isDataUri(uri) || Uris.isAbsoluteUri(uri)) {
        return undefined;
      }
      let decodedUri = uri;
      try {
        decodedUri = decodeURIComponent(uri);
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
      } catch (error) {
        // Use the URI as it is
      }
      return Paths.join(baseDirectory, decodedUri);
    };
    const isOutside = (key: string) =>
      key === ".." || key.startsWith("../") || path.posix.isAbsolute(key);

    const report = (uri: string, reason: string) => {
      logger.warn(
        `The URI ${uri} in ${tilesetJsonKey} ${reason}. ` +
          `It will not be resolvable in the output.`
      );
      unresolvedUris.push(uri);
    };

    const checkUri = (uri: string, isTemplate: boolean): string | undefined => {
      const key = resolve(uri);
      if (key === undefined) {
        return undefined;
      }
      if (isOutside(key)) {
        report(uri, "refers to a location outside of the input");
        return undefined;
      }
      if (!isTemplate && !sourceKeys.has(key)) {
        report(uri, "refers to an entry that does not exist in the input");
        return undefined;
      }
      return key;
    };

    if (tileset.schemaUri) {
      checkUri(tileset.schemaUri, false);
    }

    const externalTilesetJsonKeys: string[] = [];
    await Tiles.traverseExplicit(tileset.root, async (tilePath: Tile[]) => {
      const tile = tilePath[tilePath.length - 1];
      const isImplicitRoot = tile.implicitTiling !== undefined;
      const contentUris = Tiles.getContentUris(tile);
      for (const contentUri of contentUris) {
        const key = checkUri(contentUri, isImplicitRoot);
        if (key !== undefined && !isImplicitRoot) {
          if (Paths.hasExtension(key, ".json")) {
            externalTilesetJsonKeys.push(key);
          }
        }
      }
      const subtreesUri = tile.implicitTiling?.subtrees?.uri;
      if (subtreesUri) {
        checkUri(subtreesUri, true);
      }
      return true;
    });

    for (const externalTilesetJsonKey of externalTilesetJsonKeys) {
      await TilesetConverter.checkReferencedUrisInternal(
        tilesetSource,
        externalTilesetJsonKey,
        sourceKeys,
        visitedTilesetJsonKeys,
        unresolvedUris
      );
    }
  }
}
