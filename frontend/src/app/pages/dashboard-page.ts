import { HttpClient } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../core/auth.service';
import type { ApiResponse, DashboardStats } from '../core/models';
import { ORDER_STATUS_HEX, extractErrorMessage, formatCurrency } from '../core/utils';

@Component({
  selector: 'app-dashboard-page',
  imports: [RouterLink],
  template: `
    @if (loading()) {
      <div class="space-y-6">
        <div class="h-8 w-56 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse"></div>
        <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          @for (i of [1, 2, 3, 4]; track i) {
            <div class="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse"></div>
          }
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div class="h-80 lg:col-span-2 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse"></div>
          <div class="h-80 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse"></div>
        </div>
      </div>
    } @else if (error(); as err) {
      <div class="rounded-xl border border-rose-300 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-4 text-sm text-rose-700 dark:text-rose-200 flex justify-between items-center">
        <span>{{ err }}</span>
        <button type="button" (click)="load()" class="underline font-semibold">Retry</button>
      </div>
    } @else if (stats(); as s) {
      <div class="space-y-6">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 class="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Executive Overview</h1>
            <p class="text-sm text-slate-500 dark:text-slate-400">
              Live supply chain KPIs, order velocity, and inventory health.
            </p>
          </div>
          <a
            routerLink="/orders"
            class="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
          >
            Manage Orders →
          </a>
        </div>

        <!-- KPIs -->
        <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <p class="text-sm font-medium text-slate-500 dark:text-slate-400">
              {{ auth.user()?.role === 'dealer' ? 'Total Spend' : 'Total Revenue' }}
            </p>
            <p class="mt-3 text-2xl font-bold text-slate-900 dark:text-white">{{ fmtCurrency(s.kpis.totalRevenue) }}</p>
          </div>
          <div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <p class="text-sm font-medium text-slate-500 dark:text-slate-400">Active Orders</p>
            <p class="mt-3 text-2xl font-bold text-slate-900 dark:text-white">{{ s.kpis.totalOrders.toLocaleString() }}</p>
          </div>
          <div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <p class="text-sm font-medium text-slate-500 dark:text-slate-400">Catalog SKUs</p>
            <p class="mt-3 text-2xl font-bold text-slate-900 dark:text-white">{{ s.kpis.totalProducts.toLocaleString() }}</p>
          </div>
          <div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <p class="text-sm font-medium text-slate-500 dark:text-slate-400">
              {{ auth.user()?.role === 'admin' ? 'Pending Approvals' : 'Low-Stock SKUs' }}
            </p>
            <p class="mt-3 text-2xl font-bold text-amber-600 dark:text-amber-400">
              {{ (auth.user()?.role === 'admin' ? s.kpis.pendingUsersCount : s.kpis.lowStockCount).toLocaleString() }}
            </p>
          </div>
        </div>

        <!-- Charts -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div class="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div class="mb-4">
              <h2 class="text-base font-semibold text-slate-900 dark:text-white">6-Month Revenue Trend</h2>
              <p class="text-xs text-slate-500 dark:text-slate-400">Excludes cancelled orders</p>
            </div>
            <div class="h-64 flex items-end gap-3 pt-4">
              @for (m of s.monthlySales; track m.label) {
                <div class="flex-1 flex flex-col items-center gap-1.5 h-full justify-end min-w-0" [title]="m.label + ': ' + fmtCurrency(m.revenue) + ' (' + m.orders + ' orders)'">
                  <span class="text-[10px] font-semibold text-slate-500">{{ '$' + (m.revenue / 1000).toFixed(1) + 'k' }}</span>
                  <div class="w-full max-w-[48px] flex-1 flex items-end">
                    <div
                      class="w-full rounded-t-lg bg-gradient-to-t from-indigo-600 to-indigo-400 transition-all"
                      [style.height.%]="barPct(m.revenue, maxRevenue())"
                    ></div>
                  </div>
                  <span class="text-xs font-medium text-slate-500 truncate max-w-full">{{ m.label }}</span>
                </div>
              }
            </div>
          </div>

          <div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <h2 class="text-base font-semibold text-slate-900 dark:text-white">Order Status Mix</h2>
            <p class="text-xs text-slate-500 dark:text-slate-400 mb-4">Current distribution across workflow stages</p>
            @if (s.orderStatusBreakdown.length === 0) {
              <p class="text-sm text-slate-500 py-16 text-center">No orders yet</p>
            } @else {
              <div class="space-y-3 mt-4">
                @for (entry of s.orderStatusBreakdown; track entry.status) {
                  <div class="space-y-1">
                    <div class="flex items-center justify-between text-xs">
                      <span class="flex items-center gap-1.5 capitalize text-slate-700 dark:text-slate-300">
                        <span class="h-2.5 w-2.5 rounded-full" [style.backgroundColor]="statusHex[entry.status]"></span>
                        {{ entry.status }}
                      </span>
                      <span class="font-semibold text-slate-900 dark:text-white">{{ entry.count }}</span>
                    </div>
                    <div class="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        class="h-full rounded-full transition-all"
                        [style.backgroundColor]="statusHex[entry.status]"
                        [style.width.%]="totalStatusCount() > 0 ? (entry.count / totalStatusCount()) * 100 : 0"
                      ></div>
                    </div>
                  </div>
                }
              </div>
            }
          </div>
        </div>

        <!-- Bottom tables -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div class="flex items-center justify-between mb-4">
              <h2 class="text-base font-semibold text-slate-900 dark:text-white">Top Selling SKUs</h2>
              <a routerLink="/inventory" class="text-xs font-semibold text-indigo-600 dark:text-indigo-400">View catalog</a>
            </div>
            @if (s.topSellingProducts.length === 0) {
              <p class="text-sm text-slate-500 py-8 text-center">No sales data yet</p>
            } @else {
              <div class="overflow-x-auto">
                <table class="w-full text-sm">
                  <thead>
                    <tr class="border-b border-slate-200 dark:border-slate-800 text-left text-xs uppercase text-slate-500">
                      <th class="pb-2.5 font-medium">Product</th>
                      <th class="pb-2.5 font-medium text-right">Qty Sold</th>
                      <th class="pb-2.5 font-medium text-right">Revenue</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                    @for (item of s.topSellingProducts; track item.inventoryId) {
                      <tr>
                        <td class="py-3">
                          <p class="font-medium text-slate-900 dark:text-white">{{ item.productName }}</p>
                          <p class="text-xs text-slate-500">{{ item.sku }}</p>
                        </td>
                        <td class="py-3 text-right font-medium text-slate-700 dark:text-slate-300">{{ item.quantitySold }}</td>
                        <td class="py-3 text-right font-semibold text-slate-900 dark:text-white">{{ fmtCurrency(item.revenue) }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>

          <div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div class="flex items-center justify-between mb-4">
              <h2 class="text-base font-semibold text-slate-900 dark:text-white">Low-Stock Alerts</h2>
              <span class="rounded-full bg-amber-100 dark:bg-amber-900/40 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                {{ s.kpis.lowStockCount }} below reorder
              </span>
            </div>
            @if (s.lowStockProducts.length === 0) {
              <p class="text-sm text-emerald-600 dark:text-emerald-400 py-8 text-center">
                All active SKUs are healthy and above reorder thresholds.
              </p>
            } @else {
              <div class="space-y-3">
                @for (item of s.lowStockProducts; track item.id) {
                  <div class="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5">
                    <div class="flex items-center justify-between gap-2">
                      <div>
                        <p class="text-sm font-medium text-slate-900 dark:text-white">{{ item.productName }}</p>
                        <p class="text-xs text-slate-500">{{ item.sku }}</p>
                      </div>
                      <span class="text-xs font-semibold text-rose-600 dark:text-rose-400">
                        {{ item.quantity }} / {{ item.reorderLevel }} {{ item.unit }}
                      </span>
                    </div>
                    <div class="mt-2 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div class="h-full rounded-full bg-amber-500" [style.width.%]="stockRatio(item.quantity, item.reorderLevel)"></div>
                    </div>
                  </div>
                }
              </div>
            }
          </div>
        </div>
      </div>
    }
  `,
})
export class DashboardPage implements OnInit {
  private readonly http = inject(HttpClient);
  readonly auth = inject(AuthService);
  private readonly api = environment.apiUrl;

  readonly fmtCurrency = formatCurrency;
  readonly statusHex = ORDER_STATUS_HEX;

  readonly stats = signal<DashboardStats | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly maxRevenue = computed(() => {
    const items = this.stats()?.monthlySales ?? [];
    return Math.max(1, ...items.map((m) => m.revenue));
  });

  readonly totalStatusCount = computed(() =>
    (this.stats()?.orderStatusBreakdown ?? []).reduce((sum, e) => sum + e.count, 0)
  );

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  barPct(val: number, max: number): number {
    if (val <= 0) return 3;
    return Math.max(8, Math.round((val / max) * 100));
  }

  stockRatio(qty: number, reorder: number): number {
    if (reorder <= 0) return 100;
    return Math.min(100, Math.round((qty / reorder) * 100));
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const res = await firstValueFrom(
        this.http.get<ApiResponse<DashboardStats>>(`${this.api}/dashboard/stats`)
      );
      this.stats.set(res.data);
    } catch (err) {
      this.error.set(extractErrorMessage(err, 'Failed to load dashboard analytics'));
    } finally {
      this.loading.set(false);
    }
  }
}
