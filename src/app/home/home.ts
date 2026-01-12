import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../auth/auth.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './home.html',
  styleUrls: ['./home.css']
})
export class HomeComponent {
  constructor(public auth: AuthService) {}

  get primaryCtaLink(): string {
    if (!this.auth.user()) return '/signup';
    return this.auth.user()?.role === 'seller' ? '/seller' : '/products';
  }

  get primaryCtaText(): string {
    if (!this.auth.user()) return 'Get Started';
    return this.auth.user()?.role === 'seller' ? 'Open Seller Studio' : 'Browse Products';
  }
}
