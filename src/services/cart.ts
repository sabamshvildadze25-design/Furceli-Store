import type { Product } from './catalog.js';
import { record } from '../utils/validation.js';
export interface Reader<T> {
  read(): T;
}
export interface Writer<T> {
  write(data: T): void;
}
export interface Repository<T> extends Reader<T>, Writer<T> {}
type Quantities = Record<number, number>;
export const cartKey = 'page.products.cart.v1';
export class BrowserCart implements Repository<Quantities> {
  constructor(private storage: Storage) {}
  read(): Quantities {
    try {
      const data: unknown = JSON.parse(this.storage.getItem(cartKey) ?? '{}');
      const items: Quantities = {};
      if (record(data))
        for (const [key, value] of Object.entries(data)) {
          if (
            /^[1-9]\d*$/.test(key) &&
            typeof value === 'number' &&
            Number.isInteger(value) &&
            value > 0 &&
            value <= 99
          )
            items[Number(key)] = value;
        }
      return items;
    } catch {
      return {};
    }
  }
  write(items: Quantities) {
    this.storage.setItem(cartKey, JSON.stringify(items));
  }
}
export class Cart {
  #items: Quantities;
  constructor(
    private products: Product[],
    private repository: Repository<Quantities>
  ) {
    this.#items = repository.read();
  }
  reload() {
    this.#items = this.repository.read();
  }
  change(id: number, delta: 1 | -1) {
    if (!this.products.some((b) => b.id === id)) return;
    const quantity = (this.#items[id] ?? 0) + delta;
    if (quantity > 99)
      throw new Error('ერთი პროდუქტის მაქსიმალური რაოდენობაა 99');
    const next = { ...this.#items };
    if (quantity <= 0) delete next[id];
    else next[id] = quantity;
    this.repository.write(next);
    this.#items = next;
  }
  clear() {
    this.repository.write({});
    this.#items = {};
  }
  get lines() {
    return this.products
      .filter((product) => this.#items[product.id])
      .map((product) => ({ product, quantity: this.#items[product.id] ?? 0 }));
  }
  get total() {
    return this.lines.reduce(
      (sum, line) => sum + line.product.price * line.quantity,
      0
    );
  }
}
export abstract class Delivery {
  abstract fee(total: number): number;
}
export class Pickup extends Delivery {
  fee() {
    return 0;
  }
}
export class Courier extends Delivery {
  fee(total: number) {
    return total >= 5000 || total === 0 ? 0 : 500;
  }
}
