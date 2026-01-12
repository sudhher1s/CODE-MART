import { Routes } from '@angular/router';
import { HomeComponent } from './home/home';
import { ProductsComponent } from './products/products';
import { LoginComponent } from './login/login';
import { SignupComponent } from './signup/signup';
import { CartComponent } from './cart/cart';
import { SellerComponent } from './seller/seller';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'products', component: ProductsComponent },
  { path: 'login', component: LoginComponent },
  { path: 'signup', component: SignupComponent },
  { path: 'cart', component: CartComponent },
  { path: 'seller', component: SellerComponent },
  { path: '**', redirectTo: '' }
];
