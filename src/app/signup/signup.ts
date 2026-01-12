import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService, UserRole } from '../auth/auth.service';

@Component({
  selector: 'app-signup',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './signup.html',
  styleUrls: ['./signup.css']
})
export class SignupComponent {
  email = '';
  password = '';
  role: UserRole = 'buyer';
  sellType = '';

  loading = signal(false);
  error = signal<string | null>(null);

  constructor(
    public auth: AuthService,
    private router: Router
  ) {}

  async submit() {
    this.error.set(null);
    if (this.role === 'seller' && !this.sellType.trim()) {
      this.error.set('Please choose what you want to sell.');
      return;
    }
    this.loading.set(true);
    try {
      await this.auth.signup(
        this.email,
        this.password,
        this.role,
        this.role === 'seller' ? this.sellType : undefined
      );
      await this.router.navigateByUrl(this.role === 'seller' ? '/seller' : '/products');
    } catch (e: any) {
      this.error.set(e?.message || 'Signup failed');
    } finally {
      this.loading.set(false);
    }
  }
}
