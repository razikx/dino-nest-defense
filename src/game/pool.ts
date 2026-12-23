export interface Poolable {
  active: boolean;
}

// Fixed-capacity object pool prevents mid-wave GC pauses on iOS Safari.
export class ObjectPool<T extends Poolable> {
  readonly items: T[];

  constructor(capacity: number, factory: () => T) {
    this.items = Array.from({ length: capacity }, factory);
  }

  acquire(): T | null {
    for (let i = 0; i < this.items.length; i++) {
      if (!this.items[i].active) {
        this.items[i].active = true;
        return this.items[i];
      }
    }
    return null;
  }

  clear(): void {
    for (let i = 0; i < this.items.length; i++) {
      this.items[i].active = false;
    }
  }
}
