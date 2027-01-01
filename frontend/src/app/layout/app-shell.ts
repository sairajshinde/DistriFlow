import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { environment } from '../../environments/environment';
import { AuthService } from '../core/auth.service';
import type { UserRole } from '../core/models';
import { ThemeService } from '../core/theme.service';
import { ToastService } from '../core/toast.service';
import { ROLE_LABELS, ROLE_STYLES } from '../core/utils';

interface NavItem {
  to: string;
  label: string;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', roles: ['admin', 'distributor', 'dealer'] },
  { to: '/inventory', label: 'Inventory', roles: ['admin', 'distributor', 'dealer'] },
  { to: '/orders', label: 'Orders', roles: ['admin', 'distributor', 'dealer'] },
  { to: '/users', label: 'Partner Approvals', roles: ['admin'] },
];

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="min-h-screen bg-slate-50 dark:bg-slate-950 flex">
      <!-- Desktop sidebar -->
      <aside class="hidden lg:flex w-64 shrink-0 flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 h-screen">
        <div class="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 px-5 py-4">
          <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" /><path d="m3.3 7 8.7 5 8.7-5" /><path d="M12 22V12" /></svg>
          </div>
          <div>
            <span class="text-base font-bold tracking-tight text-slate-900 dark:text-white">DistriFlow</span>
            <p class="text-[11px] font-medium text-slate-500 dark:text-slate-400">Dealer & Distributor Hub</p>
          </div>
        </div>

        <nav class="flex-1 space-y-1 p-3">
          @for (item of visibleNav(); track item.to) {
            <a
              [routerLink]="item.to"
              routerLinkActive="bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
              class="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100 transition-colors"
            >
              {{ item.label }}
            </a>
          }
          <div class="pt-4 mt-4 border-t border-slate-200 dark:border-slate-800">
            <a
              [href]="docsUrl"
              target="_blank"
              rel="noreferrer"
              class="flex items-center justify-between rounded-xl px-3.5 py-2 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/70"
            >
              <span>OpenAPI Docs</span>
              <span>↗</span>
            </a>
          </div>
        </nav>

        @if (auth.user(); as u) {
          <div class="border-t border-slate-200 dark:border-slate-800 p-4">
            <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
              <div class="flex items-center justify-between gap-2">
                <p class="truncate text-sm font-semibold text-slate-900 dark:text-white">{{ u.name }}</p>
                <span [class]="'rounded-md px-2 py-0.5 text-[11px] font-semibold ' + roleStyles[u.role]">
                  {{ roleLabels[u.role] }}
                </span>
              </div>
              <p class="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">{{ u.companyName || u.email }}</p>
            </div>
            <button
              type="button"
              (click)="logout()"
              class="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
            >
              Sign Out
            </button>
          </div>
        }
      </aside>

      <!-- Mobile drawer -->
      @if (sidebarOpen()) {
        <div class="fixed inset-0 z-40 lg:hidden flex">
          <div class="fixed inset-0 bg-slate-950/50 backdrop-blur-sm" (click)="sidebarOpen.set(false)"></div>
          <aside class="relative z-10 w-64 max-w-[80vw] bg-white dark:bg-slate-900 h-full shadow-2xl border-r border-slate-200 dark:border-slate-800 flex flex-col">
            <div class="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
              <span class="text-base font-bold text-slate-900 dark:text-white">DistriFlow</span>
              <button type="button" (click)="sidebarOpen.set(false)" class="rounded-lg p-1 text-slate-500">✕</button>
            </div>
            <nav class="flex-1 p-3 space-y-1">
              @for (item of visibleNav(); track item.to) {
                <a
                  [routerLink]="item.to"
                  (click)="sidebarOpen.set(false)"
                  routerLinkActive="bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                  class="flex items-center rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300"
                >
                  {{ item.label }}
                </a>
              }
            </nav>
            <div class="p-4 border-t border-slate-200 dark:border-slate-800">
              <button type="button" (click)="logout()" class="w-full rounded-xl border border-slate-200 dark:border-slate-700 py-2 text-sm font-medium">
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      }

      <!-- Main content -->
      <div class="flex-1 min-w-0 flex flex-col">
        <header class="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md px-4 sm:px-6 lg:px-8">
          <div class="flex items-center gap-3">
            <button type="button" (click)="sidebarOpen.set(true)" class="lg:hidden rounded-lg p-2 text-slate-600 dark:text-slate-300" aria-label="Open menu">
              <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" /></svg>
            </button>
            <div class="text-sm text-slate-500 dark:text-slate-400">
              {{ auth.user()?.region ? 'Region: ' + auth.user()?.region : 'Distribution Operations Console' }}
            </div>
          </div>
          <button
            type="button"
            (click)="theme.toggle()"
            class="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            aria-label="Toggle color theme"
          >
            @if (theme.dark()) {
              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" /></svg>
            } @else {
              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" /></svg>
            }
          </button>
        </header>
        <main class="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class AppShell {
  readonly auth = inject(AuthService);
  readonly theme = inject(ThemeService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly roleLabels = ROLE_LABELS;
  readonly roleStyles = ROLE_STYLES;
  readonly sidebarOpen = signal(false);
  readonly docsUrl = environment.apiUrl.replace(/\/api\/?$/, '') + '/api-docs';

  readonly visibleNav = computed(() => {
    const role = this.auth.user()?.role;
    return role ? NAV_ITEMS.filter((item) => item.roles.includes(role)) : [];
  });

  async logout(): Promise<void> {
    await this.auth.logout();
    this.toast.info('Signed out');
    void this.router.navigate(['/login']);
  }
}
