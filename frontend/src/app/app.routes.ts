import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/auth.guard';
import { AppShell } from './layout/app-shell';
import { LoginPage } from './pages/login-page';
import { SignupPage } from './pages/signup-page';
import { DashboardPage } from './pages/dashboard-page';
import { InventoryPage } from './pages/inventory-page';
import { OrdersPage } from './pages/orders-page';
import { UsersPage } from './pages/users-page';

export const routes: Routes = [
  { path: 'login', component: LoginPage },
  { path: 'signup', component: SignupPage },
  {
    path: '',
    component: AppShell,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', component: DashboardPage },
      { path: 'inventory', component: InventoryPage },
      { path: 'orders', component: OrdersPage },
      { path: 'users', component: UsersPage, canActivate: [roleGuard(['admin'])] },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
