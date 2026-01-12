import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { CartService } from '../cart/cart.service';

interface Product {
  id: number;
  name: string;
  category?: string;
  description?: string;
  price: number;
  stock: number;
  inCart: boolean;
}

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './products.html',
  styleUrls: ['./products.css']
})
export class ProductsComponent {
  // Signal for reactive data (Angular 21)
  private readonly fallbackProducts: Product[] = [
    { id: 1, name: 'React Dashboard Template', category: 'UI Templates', price: 499, stock: 5, inCart: false },
    { id: 2, name: 'Python DSA Notes (Complete)', category: 'Books/Notes', price: 299, stock: 0, inCart: false },
    { id: 3, name: 'Tailwind UI Kit Pro', category: 'UI Templates', price: 799, stock: 2, inCart: false },
    { id: 4, name: 'Angular 21 Course', category: 'Course Material', price: 999, stock: 8, inCart: false },
    { id: 5, name: 'Figma Design System', category: 'UI Templates', price: 199, stock: 1, inCart: false },
  ];

  products = signal<Product[]>([...this.fallbackProducts]);

  constructor(
    public auth: AuthService,
    private cart: CartService,
    private router: Router
  ) {
    if (this.auth.user()?.role === 'seller') {
      void this.router.navigateByUrl('/seller');
      return;
    }
    this.init();
  }

  private async init() {
    await this.refreshFromApi();
    await this.cart.load();
    this.applyCartToProducts();
  }

  private applyCartToProducts() {
    const inCartIds = new Set(this.cart.items().map((i) => i.productId));
    this.products.update((items) =>
      items.map((p) => ({
        ...p,
        inCart: inCartIds.has(p.id) || p.inCart
      }))
    );
  }

  private async refreshFromApi() {
    try {
      const res = await fetch('/api/products');
      if (!res.ok) return;
      const apiProducts = (await res.json()) as Array<
        Pick<Product, 'id' | 'name' | 'price' | 'stock' | 'category' | 'description'>
      >;

      const inCartById = new Map(this.products().map((p) => [p.id, p.inCart] as const));
      this.products.set(
        apiProducts.map((p) => ({
          ...p,
          inCart: inCartById.get(p.id) ?? false
        }))
      );
    } catch {
      // If API is not running, keep fallback TS array.
    }
  }

  trackById = (index: number, product: Product) => product.id;

  toggleCart(productId: number) {
    const product = this.products().find(p => p.id === productId);
    if (product && product.stock > 0) {
      if (this.auth.isLoggedIn) {
        const next = !product.inCart;
        product.inCart = next;
        this.products.update(products => [...products]);

        if (next) {
          void this.cart.add(productId).then(() => this.applyCartToProducts());
        } else {
          void this.cart.remove(productId).then(() => this.applyCartToProducts());
        }
        return;
      }

      product.inCart = !product.inCart;
      this.products.update(products => [...products]); // Trigger reactivity
    }
  }

  getCartCount() {
    return this.products().filter(p => p.inCart).length;
  }
}
