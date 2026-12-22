import fs from "fs";
import path from "path";

import { Paths } from "../../base";
import { DataError } from "../../base";
import { DeveloperError } from "../../base";

import { TilesetTarget } from "./TilesetTarget";

/**
 * Implementation of a TilesetTarget that writes into
 * a directory of a file system
 *
 * @internal
 */
export class TilesetTargetFs implements TilesetTarget {
  /**
   * The name of the output directory
   */
  private fullOutputName: string | undefined;

  /**
   * Whether output files should be overwritten if they
   * already exist.
   */
  private overwrite: boolean;

  /**
   * Default constructor
   */
  constructor() {
    this.fullOutputName = undefined;
    this.overwrite = false;
  }

  /** {@inheritDoc TilesetTarget.begin} */
  async begin(fullOutputName: string, overwrite: boolean) {
    if (this.fullOutputName) {
      throw new DeveloperError("Target already opened");
    }
    const extension = path.extname(fullOutputName);
    if (extension === "") {
      this.fullOutputName = fullOutputName;
    } else {
      this.fullOutputName = path.dirname(fullOutputName);
    }
    this.overwrite = overwrite;
    if (!fs.existsSync(this.fullOutputName)) {
      try {
        fs.mkdirSync(this.fullOutputName, { recursive: true });
      } catch (error) {
        throw new DataError(`${error}`);
      }
    }
  }

  /** {@inheritDoc TilesetTarget.addEntry} */
  async addEntry(key: string, content: Buffer) {
    if (!this.fullOutputName) {
      throw new DeveloperError("Target is not opened. Call 'begin' first.");
    }
    const fullOutputFileName = path.join(this.fullOutputName, key);
    if (fs.existsSync(fullOutputFileName)) {
      if (!this.overwrite) {
        throw new DeveloperError("File already exists: " + fullOutputFileName);
      }
    }
    Paths.ensureDirectoryExists(path.dirname(fullOutputFileName));
    try {
      fs.writeFileSync(fullOutputFileName, content);
    } catch (error) {
      throw new DataError(`${error}`);
    }
  }

  /** {@inheritDoc TilesetTarget.end} */
  async end() {
    if (!this.fullOutputName) {
      throw new DeveloperError("Target is not opened. Call 'begin' first.");
    }
    this.fullOutputName = undefined;
    this.overwrite = false;
  }
}
