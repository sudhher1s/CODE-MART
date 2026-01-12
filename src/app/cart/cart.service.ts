import { Injectable, signal } from '@angular/core';
import { AuthService } from '../auth/auth.service';

export interface CartItem {
  productId: number;
  qty: number;
}

@Injectable({ providedIn: 'root' })
export class CartService {
  items = signal<CartItem[]>([]);

  constructor(private auth: AuthService) {}

  async load() {
    if (!this.auth.isLoggedIn) {
      this.items.set([]);
      return;
    }

    const res = await fetch('/api/cart', {
      headers: {
        ...this.auth.authHeaders()
      }
    });

    if (!res.ok) {
      this.items.set([]);
      return;
    }

    const data = (await res.json()) as CartItem[];
    this.items.set(data);
  }

  async add(productId: number) {
    if (!this.auth.isLoggedIn) return;

    const res = await fetch('/api/cart/add', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...this.auth.authHeaders()
      },
      body: JSON.stringify({ productId })
    });

    if (!res.ok) return;
    const data = (await res.json()) as CartItem[];
    this.items.set(data);
  }

  async remove(productId: number) {
    if (!this.auth.isLoggedIn) return;

    const res = await fetch('/api/cart/remove', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...this.auth.authHeaders()
      },
      body: JSON.stringify({ productId })
    });

    if (!res.ok) return;
    const data = (await res.json()) as CartItem[];
    this.items.set(data);
  }

  isInCart(productId: number): boolean {
    return this.items().some((i) => i.productId === productId);
  }
}
