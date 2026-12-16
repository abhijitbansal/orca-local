/** Per-key event times within a sliding window, for caps on automatic host actions. */
export class SlidingEventWindow {
  private readonly events = new Map<string, number[]>()

  constructor(
    private readonly windowMs: number,
    private readonly now: () => number
  ) {}

  /** Oldest first. */
  recent(key: string): number[] {
    const now = this.now()
    return (this.events.get(key) ?? []).filter((at) => now - at < this.windowMs)
  }

  record(key: string): void {
    this.events.set(key, [...this.recent(key), this.now()])
  }

  forget(key: string): void {
    this.events.delete(key)
  }
}
