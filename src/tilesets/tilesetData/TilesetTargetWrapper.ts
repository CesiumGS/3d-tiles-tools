import { TilesetTarget } from "./TilesetTarget";

/**
 * Implementation of a TilesetTarget that delegates writing to
 * another TilesetTarget, but transforms the buffer data
 * (e.g. for compression)
 *
 * @internal
 */
export class TilesetTargetWrapper implements TilesetTarget {
  /**
   * The delegate
   */
  private readonly delegate: TilesetTarget;

  /**
   * The transform for the buffer data
   */
  private readonly transform: (b: Buffer) => Promise<Buffer>;

  /**
   * Default constructor
   *
   * @param delegate - The delegate
   * @param transform - The transform for the buffer data
   */
  constructor(
    delegate: TilesetTarget,
    transform: (b: Buffer) => Promise<Buffer>
  ) {
    this.delegate = delegate;
    this.transform = transform;
  }

  /** {@inheritDoc TilesetTarget.begin} */
  async begin(fullOutputName: string, overwrite: boolean) {
    await this.delegate.begin(fullOutputName, overwrite);
  }

  /** {@inheritDoc TilesetTarget.addEntry} */
  async addEntry(key: string, content: Buffer) {
    const transformedContent = await this.transform(content);
    await this.delegate.addEntry(key, transformedContent);
  }

  /** {@inheritDoc TilesetTarget.end} */
  async end() {
    await this.delegate.end();
  }
}
