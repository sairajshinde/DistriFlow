import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';
import { extractErrorMessage } from '../core/utils';

@Component({
  selector: 'app-login-page',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="min-h-screen grid lg:grid-cols-2 bg-slate-50 dark:bg-slate-950">
      <div class="hidden lg:flex flex-col justify-between bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-12 text-white">
        <div class="flex items-center gap-3">
          <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500 shadow-lg shadow-indigo-500/30">
            <svg class="h-6 w-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" /><path d="m3.3 7 8.7 5 8.7-5" /><path d="M12 22V12" /></svg>
          </div>
          <div>
            <p class="text-lg font-bold tracking-tight">DistriFlow</p>
            <p class="text-xs text-indigo-200/80">Supply Chain Operations</p>
          </div>
        </div>

        <div class="max-w-md space-y-6">
          <h1 class="text-4xl font-bold leading-tight tracking-tight">
            Unified dealer & distributor operations, built for scale.
          </h1>
          <p class="text-slate-300 text-base leading-relaxed">
            Onboard regional partners, manage SKU stock levels with real-time reorder alerts,
            process transactional purchase orders, and track 6-month revenue analytics from one workspace.
          </p>
          <div class="grid grid-cols-3 gap-4 pt-4 border-t border-white/10">
            <div><p class="text-2xl font-bold">RBAC</p><p class="text-xs text-slate-400">3 role scopes</p></div>
            <div><p class="text-2xl font-bold">ACID</p><p class="text-xs text-slate-400">Locked stock updates</p></div>
            <div><p class="text-2xl font-bold">JWT</p><p class="text-xs text-slate-400">Refresh rotation</p></div>
          </div>
        </div>

        <p class="text-xs text-slate-400">DistriFlow v2.0 • Angular 22 + Express + TypeScript + MySQL + Redis</p>
      </div>

      <div class="flex items-center justify-center p-6 sm:p-10">
        <div class="w-full max-w-md space-y-6">
          <div class="lg:hidden flex items-center gap-2.5 mb-2">
            <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" /><path d="m3.3 7 8.7 5 8.7-5" /><path d="M12 22V12" /></svg>
            </div>
            <span class="text-lg font-bold text-slate-900 dark:text-white">DistriFlow</span>
          </div>

          <div>
            <h2 class="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Sign in to your workspace</h2>
            <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Enter your partner credentials or choose a demo role below.
            </p>
          </div>

          <div class="space-y-2.5">
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Demo Access</p>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              @for (acct of demoAccounts; track acct.role) {
                <button
                  type="button"
                  [disabled]="submitting()"
                  (click)="demoLogin(acct.email, acct.password)"
                  [class]="'flex flex-col items-start rounded-xl border bg-white dark:bg-slate-900 p-3 text-left transition-all disabled:opacity-60 ' + acct.accent"
                >
                  <span class="text-sm font-semibold text-slate-900 dark:text-white">{{ acct.role }}</span>
                  <span class="text-[11px] text-slate-500 dark:text-slate-400 leading-tight mt-1">{{ acct.hint }}</span>
                </button>
              }
            </div>
          </div>

          <div class="relative flex items-center">
            <div class="flex-grow border-t border-slate-200 dark:border-slate-800"></div>
            <span class="mx-3 text-xs text-slate-400">or sign in with email</span>
            <div class="flex-grow border-t border-slate-200 dark:border-slate-800"></div>
          </div>

          <form (ngSubmit)="submit()" class="space-y-4">
            @if (error(); as err) {
              <div class="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm text-rose-700 dark:text-rose-200">
                {{ err }}
              </div>
            }
            <div>
              <label for="login-email" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Email address</label>
              <input
                id="login-email"
                name="email"
                type="email"
                required
                [(ngModel)]="email"
                placeholder="you@company.com"
                class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <div>
              <label for="login-password" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Password</label>
              <input
                id="login-password"
                name="password"
                type="password"
                required
                [(ngModel)]="password"
                placeholder="••••••••"
                class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <button
              type="submit"
              [disabled]="submitting()"
              class="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 transition-colors"
            >
              {{ submitting() ? 'Signing in...' : 'Sign In →' }}
            </button>
          </form>

          <p class="text-center text-sm text-slate-500 dark:text-slate-400">
            New dealer or distributor?
            <a routerLink="/signup" class="font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400">Request onboarding</a>
          </p>
        </div>
      </div>
    </div>
  `,
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  email = '';
  password = '';
  readonly error = signal<string | null>(null);
  readonly submitting = signal(false);

  readonly demoAccounts = [
    {
      role: 'Admin',
      email: 'admin@distriflow.io',
      password: 'Password123!',
      hint: 'Full portal + approvals',
      accent: 'border-indigo-200 hover:border-indigo-400 dark:border-indigo-900 dark:hover:border-indigo-600',
    },
    {
      role: 'Distributor',
      email: 'distributor@distriflow.io',
      password: 'Password123!',
      hint: 'Inventory + fulfillment',
      accent: 'border-cyan-200 hover:border-cyan-400 dark:border-cyan-900 dark:hover:border-cyan-600',
    },
    {
      role: 'Dealer',
      email: 'dealer@distriflow.io',
      password: 'Password123!',
      hint: 'Browse SKUs + place orders',
      accent: 'border-emerald-200 hover:border-emerald-400 dark:border-emerald-900 dark:hover:border-emerald-600',
    },
  ];

  demoLogin(em: string, pw: string): void {
    this.email = em;
    this.password = pw;
    void this.submit();
  }

  async submit(): Promise<void> {
    this.error.set(null);
    this.submitting.set(true);
    try {
      const user = await this.auth.login(this.email, this.password);
      this.toast.success(`Welcome back, ${user.name}`);
      void this.router.navigate(['/dashboard']);
    } catch (err) {
      this.error.set(extractErrorMessage(err, 'Unable to sign in'));
    } finally {
      this.submitting.set(false);
    }
  }
}
