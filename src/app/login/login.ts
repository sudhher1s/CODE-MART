import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../auth/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './login.html',
  styleUrls: ['./login.css']
})
export class LoginComponent {
  email = '';
  password = '';

  loading = signal(false);
  error = signal<string | null>(null);

  constructor(
    public auth: AuthService,
    private router: Router
  ) {}

  async submit() {
    this.error.set(null);
    this.loading.set(true);
    try {
      await this.auth.login(this.email, this.password);
      await this.router.navigateByUrl(this.auth.user()?.role === 'seller' ? '/seller' : '/products');
    } catch (e: any) {
      this.error.set(e?.message || 'Login failed');
    } finally {
      this.loading.set(false);
    }
  }
}
