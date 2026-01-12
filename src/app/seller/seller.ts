import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AuthService } from '../auth/auth.service';

interface AssetDto {
  id: string;
  productId: number;
  originalName: string;
  url: string;
}

interface SellerProductDto {
  id: number;
  name: string;
  category?: string;
  description?: string;
  price: number;
  stock: number;
  createdAt?: string;
  updatedAt?: string;
}

@Component({
  selector: 'app-seller',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './seller.html',
  styleUrls: ['./seller.css']
})
export class SellerComponent {
  tab = signal<'overview' | 'sell' | 'items'>('overview');

  // Single Ready-to-Sell form
  productId: number | null = null;
  title = '';
  category = '';
  description = '';
  price: number | null = null;
  stock: number | null = 1;
  file: File | null = null;

  loading = signal(false);
  message = signal<string | null>(null);
  assets = signal<AssetDto[]>([]);
  myProducts = signal<SellerProductDto[]>([]);

  constructor(public auth: AuthService) {}

  get isSeller(): boolean {
    return this.auth.user()?.role === 'seller';
  }

  async openTab(next: 'overview' | 'sell' | 'items') {
    this.tab.set(next);
    if (next === 'items') await this.loadMyProducts();
  }

  async loadMyProducts() {
    if (!this.isSeller) return;
    try {
      const res = await fetch('/api/seller/products', {
        headers: {
          ...this.auth.authHeaders()
        }
      });
      if (!res.ok) {
        this.myProducts.set([]);
        return;
      }
      const data = (await res.json()) as SellerProductDto[];
      this.myProducts.set(data);
    } catch {
      this.myProducts.set([]);
    }
  }

  useProduct(p: SellerProductDto) {
    this.productId = p.id;
    this.title = p.name;
    this.category = p.category || '';
    this.description = p.description || '';
    this.price = p.price;
    this.stock = p.stock;
    this.assets.set([]);
    void this.loadAssets(p.id);
    void this.openTab('sell');
  }

  onFileChange(ev: Event) {
    const input = ev.target as HTMLInputElement;
    this.file = input.files?.[0] || null;
  }

  async readyToSell() {
    this.message.set(null);
    if (!this.isSeller) {
      this.message.set('Seller account required.');
      return;
    }

    if (this.productId == null || isNaN(this.productId) || this.productId < 1) {
      this.message.set('Please enter a valid Product ID (number >= 1).');
      return;
    }
    if (!this.title.trim()) {
      this.message.set('Please enter a product title.');
      return;
    }
    if (this.price == null || isNaN(this.price) || this.price < 0) {
      this.message.set('Please enter a valid price.');
      return;
    }
    if (this.stock == null || isNaN(this.stock) || this.stock < 0) {
      this.message.set('Please enter a valid stock quantity.');
      return;
    }
    if (!this.category.trim()) {
      this.message.set('Please choose a category.');
      return;
    }
    if (!this.file) {
      this.message.set('Please choose a file to upload.');
      return;
    }

    this.loading.set(true);
    try {
      // 1) Create/update product
      const saveRes = await fetch('/api/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...this.auth.authHeaders()
        },
        body: JSON.stringify({
          id: this.productId,
          name: this.title,
          category: this.category,
          description: this.description,
          price: this.price,
          stock: this.stock
        })
      });

      if (!saveRes.ok) {
        const body = await this.safeMessage(saveRes);
        throw new Error(body);
      }

      // 2) Upload file
      const form = new FormData();
      form.append('file', this.file);

      const res = await fetch(`/api/products/${this.productId}/assets`, {
        method: 'POST',
        headers: {
          ...this.auth.authHeaders()
        },
        body: form
      });

      if (!res.ok) {
        const body = await this.safeMessage(res);
        throw new Error(body);
      }

      this.message.set('Ready to sell! Product saved and file uploaded.');
      await this.loadAssets(this.productId);
      await this.loadMyProducts();
      this.tab.set('items');
    } catch (e: any) {
      this.message.set(e?.message || 'Failed to publish product');
    } finally {
      this.loading.set(false);
    }
  }

  async loadAssets(productId: number) {
    const res = await fetch(`/api/products/${productId}/assets`);
    if (!res.ok) {
      this.assets.set([]);
      return;
    }
    const data = (await res.json()) as AssetDto[];
    this.assets.set(data);
  }

  private async safeMessage(res: Response): Promise<string> {
    try {
      const body = (await res.json()) as any;
      return body?.message || res.statusText;
    } catch {
      return res.statusText;
    }
  }
}
