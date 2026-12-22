import fs from "fs";
import path from "path";

import { Database } from "better-sqlite3";
import DatabaseConstructor from "better-sqlite3";

import { DeveloperError } from "../../base";
import { DataError } from "../../base";

import { TilesetTarget } from "../tilesetData/TilesetTarget";

/**
 * Implementation of a TilesetTarget that creates a
 * 3DTILES (SQLITE3 database) file.
 *
 * @internal
 */
export class TilesetTarget3dtiles implements TilesetTarget {
  /**
   * The database
   */
  private db: Database | undefined;

  /**
   * Default constructor
   */
  constructor() {
    this.db = undefined;
  }

  /** {@inheritDoc TilesetTarget.begin} */
  async begin(fullOutputName: string, overwrite: boolean): Promise<void> {
    if (fs.existsSync(fullOutputName)) {
      if (overwrite) {
        fs.unlinkSync(fullOutputName);
      } else {
        throw new DeveloperError("File already exists: " + fullOutputName);
      }
    } else {
      const directory = path.dirname(fullOutputName);
      if (!fs.existsSync(directory)) {
        try {
          fs.mkdirSync(directory, { recursive: true });
        } catch (error) {
          throw new DataError(`${error}`);
        }
      }
    }

    if (this.db) {
      throw new DeveloperError("Target already opened");
    }
    this.db = new DatabaseConstructor(fullOutputName);
    try {
      this.db.pragma("journal_mode=off;");
      this.db.prepare("BEGIN").run();
      this.db
        .prepare("CREATE TABLE media (key TEXT PRIMARY KEY, content BLOB)")
        .run();
    } catch (error) {
      this.db.close();
      this.db = undefined;
      throw new DataError(`${error}`);
    }
  }

  /** {@inheritDoc TilesetTarget.addEntry} */
  async addEntry(key: string, content: Buffer): Promise<void> {
    if (!this.db) {
      throw new DeveloperError("Target is not opened. Call 'begin' first.");
    }
    const insertion = this.db.prepare("INSERT INTO media VALUES (?, ?)");
    try {
      insertion.run(key, content);
    } catch (error) {
      this.db.close();
      this.db = undefined;
      throw new DataError(`${error}`);
    }
  }

  /** {@inheritDoc TilesetTarget.end} */
  async end(): Promise<void> {
    if (!this.db) {
      throw new DeveloperError("Target is not opened. Call 'begin' first.");
    }
    try {
      this.db.prepare("COMMIT").run();
    } catch (error) {
      this.db.close();
      this.db = undefined;
      throw new DataError(`${error}`);
    }

    this.db.close();
    this.db = undefined;
  }
}
