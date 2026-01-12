import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { CartService } from './cart.service';

interface ProductDto {
  id: number;
  name: string;
  price: number;
  stock: number;
}

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './cart.html',
  styleUrls: ['./cart.css']
})
export class CartComponent {
  products = signal<ProductDto[]>([]);
  loading = signal(true);

  constructor(
    public auth: AuthService,
    public cart: CartService,
    private router: Router
  ) {
    if (this.auth.user()?.role === 'seller') {
      void this.router.navigateByUrl('/seller');
      return;
    }
    this.init();
  }

  async init() {
    this.loading.set(true);
    await this.cart.load();

    try {
      const res = await fetch('/api/products');
      if (res.ok) {
        const data = (await res.json()) as ProductDto[];
        this.products.set(data);
      }
    } finally {
      this.loading.set(false);
    }
  }

  productById(id: number): ProductDto | undefined {
    return this.products().find((p) => p.id === id);
  }

  total(): number {
    let sum = 0;
    for (const item of this.cart.items()) {
      const product = this.productById(item.productId);
      if (product) sum += product.price * (item.qty || 1);
    }
    return sum;
  }

  async remove(productId: number) {
    await this.cart.remove(productId);
  }
}
