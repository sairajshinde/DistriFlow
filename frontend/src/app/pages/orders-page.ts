import { HttpClient, HttpParams } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../core/auth.service';
import type { ApiResponse, InventoryItem, Order, OrderStatus, PaginatedResult } from '../core/models';
import { ToastService } from '../core/toast.service';
import { ORDER_STATUS_STYLES, extractErrorMessage, formatCurrency, formatDate } from '../core/utils';

const NEXT_STATUS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['approved', 'cancelled'],
  approved: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

@Component({
  selector: 'app-orders-page',
  imports: [FormsModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Purchase Orders</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">
            {{ auth.user()?.role === 'dealer' ? 'Place new orders and track fulfillment status.' : 'Review incoming dealer orders, approve dispatches, and manage stock.' }}
          </p>
        </div>
        <button type="button" (click)="createOpen.set(true)" class="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
          + New Order
        </button>
      </div>

      <div class="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <input
          [ngModel]="search()"
          (ngModelChange)="onSearch($event)"
          placeholder="Search by order number or notes..."
          class="flex-1 min-w-[200px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
        />
        <select [ngModel]="statusFilter()" (ngModelChange)="statusFilter.set($event); load()" class="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 text-sm text-slate-900 dark:text-white">
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      @if (error(); as err) {
        <div class="rounded-xl border border-rose-300 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-4 text-sm text-rose-700 dark:text-rose-200 flex justify-between">
          <span>{{ err }}</span>
          <button type="button" (click)="load()" class="underline font-semibold">Retry</button>
        </div>
      }

      <div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        @if (loading()) {
          <div class="p-4 space-y-3">
            @for (i of [1, 2, 3, 4, 5, 6]; track i) {
              <div class="h-10 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse"></div>
            }
          </div>
        } @else if (orders().length === 0) {
          <p class="px-5 py-12 text-center text-sm text-slate-500">No orders found.</p>
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead class="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-left text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th class="px-5 py-3.5 font-semibold">Order #</th>
                  <th class="px-5 py-3.5 font-semibold">Partner</th>
                  <th class="px-5 py-3.5 font-semibold">Items</th>
                  <th class="px-5 py-3.5 font-semibold text-right">Total</th>
                  <th class="px-5 py-3.5 font-semibold">Status</th>
                  <th class="px-5 py-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                @for (order of orders(); track order.id) {
                  <tr class="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td class="px-5 py-3.5">
                      <p class="font-semibold text-slate-900 dark:text-white">{{ order.orderNumber }}</p>
                      <p class="text-xs text-slate-500">{{ fmtDate(order.createdAt) }}</p>
                    </td>
                    <td class="px-5 py-3.5">
                      <p class="font-medium text-slate-800 dark:text-slate-200">{{ order.customer?.companyName || order.customer?.name || '—' }}</p>
                      <p class="text-xs text-slate-500">{{ order.customer?.email }}</p>
                    </td>
                    <td class="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-300 space-y-0.5">
                      @for (line of order.items.slice(0, 2); track line.id) {
                        <p>{{ line.quantity }}× {{ line.productName }}</p>
                      }
                      @if (order.items.length > 2) {
                        <p class="text-slate-400">+{{ order.items.length - 2 }} more</p>
                      }
                    </td>
                    <td class="px-5 py-3.5 text-right font-semibold text-slate-900 dark:text-white">{{ fmtCurrency(order.totalAmount) }}</td>
                    <td class="px-5 py-3.5">
                      <span [class]="'inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ' + statusStyles[order.status]">
                        {{ order.status }}
                      </span>
                    </td>
                    <td class="px-5 py-3.5 text-right">
                      @if (nextActions(order.status).length > 0) {
                        <div class="inline-flex flex-wrap justify-end gap-1.5">
                          @for (next of nextActions(order.status); track next) {
                            <button
                              type="button"
                              (click)="updateStatus(order.id, next)"
                              [class]="next === 'cancelled'
                                ? 'rounded-lg px-2.5 py-1 text-xs font-semibold border border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300'
                                : 'rounded-lg px-2.5 py-1 text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 capitalize'"
                            >
                              {{ next === 'cancelled' ? 'Cancel' : 'Mark ' + next }}
                            </button>
                          }
                        </div>
                      } @else {
                        <span class="text-xs text-slate-400">Completed</span>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>

      @if (createOpen()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div class="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div>
              <h2 class="text-lg font-bold text-slate-900 dark:text-white">Create Purchase Order</h2>
              <p class="text-xs text-slate-500">Totals are verified server-side and inventory stock is locked transactionally.</p>
            </div>
            <form (ngSubmit)="createOrder()" class="space-y-4">
              <div class="space-y-3">
                @for (line of lines(); track $index; let idx = $index) {
                  <div class="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
                    <select
                      [ngModel]="line.inventoryId"
                      (ngModelChange)="updateLine(idx, 'inventoryId', $event)"
                      [name]="'inv-' + idx"
                      required
                      class="flex-1 min-w-[200px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                    >
                      <option value="">Select SKU...</option>
                      @for (p of products(); track p.id) {
                        <option [value]="p.id" [disabled]="p.quantity === 0">
                          {{ p.sku }} — {{ p.productName }} ({{ p.quantity }} in stock, {{ fmtCurrency(p.unitPrice) }})
                        </option>
                      }
                    </select>
                    <input
                      type="number"
                      min="1"
                      [ngModel]="line.quantity"
                      (ngModelChange)="updateLine(idx, 'quantity', $event)"
                      [name]="'qty-' + idx"
                      required
                      class="w-24 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                    />
                    @if (lines().length > 1) {
                      <button type="button" (click)="removeLine(idx)" class="text-xs font-semibold text-rose-500 px-2 py-1">Remove</button>
                    }
                  </div>
                }
                <button type="button" (click)="addLine()" class="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  + Add another SKU line
                </button>
              </div>
              <div>
                <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Delivery / Dispatch Notes</label>
                <textarea name="notes" rows="2" [(ngModel)]="notes" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"></textarea>
              </div>
              <div class="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-800/70 px-4 py-3">
                <span class="text-sm font-medium text-slate-600 dark:text-slate-300">Estimated Order Total</span>
                <span class="text-lg font-bold text-slate-900 dark:text-white">{{ fmtCurrency(estimatedTotal()) }}</span>
              </div>
              <div class="flex justify-end gap-2">
                <button type="button" (click)="createOpen.set(false)" class="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm">Cancel</button>
                <button type="submit" [disabled]="submitting()" class="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
                  {{ submitting() ? 'Placing Order...' : 'Place Order' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
})
export class OrdersPage implements OnInit {
  private readonly http = inject(HttpClient);
  readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly api = environment.apiUrl;

  readonly fmtCurrency = formatCurrency;
  readonly fmtDate = formatDate;
  readonly statusStyles = ORDER_STATUS_STYLES;

  readonly orders = signal<Order[]>([]);
  readonly products = signal<InventoryItem[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly statusFilter = signal<'' | OrderStatus>('');
  readonly search = signal('');

  readonly createOpen = signal(false);
  readonly lines = signal<Array<{ inventoryId: string; quantity: number }>>([{ inventoryId: '', quantity: 1 }]);
  notes = '';
  readonly submitting = signal(false);
  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  readonly canManageStatus = computed(() => {
    const role = this.auth.user()?.role;
    return role === 'admin' || role === 'distributor';
  });

  readonly estimatedTotal = computed(() => {
    const byId = new Map(this.products().map((p) => [String(p.id), p]));
    return this.lines().reduce((sum, l) => {
      const prod = byId.get(String(l.inventoryId));
      return sum + (prod ? prod.unitPrice * (Number(l.quantity) || 0) : 0);
    }, 0);
  });

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  onSearch(val: string): void {
    this.search.set(val);
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => void this.load(), 200);
  }

  nextActions(status: OrderStatus): OrderStatus[] {
    if (this.canManageStatus()) return NEXT_STATUS[status];
    return status === 'pending' ? ['cancelled'] : [];
  }

  addLine(): void {
    this.lines.update((list) => [...list, { inventoryId: '', quantity: 1 }]);
  }

  removeLine(index: number): void {
    this.lines.update((list) => list.filter((_, i) => i !== index));
  }

  updateLine(index: number, field: 'inventoryId' | 'quantity', value: string | number): void {
    this.lines.update((list) =>
      list.map((item, i) => (i === index ? { ...item, [field]: field === 'quantity' ? Number(value) : String(value) } : item))
    );
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    let ordParams = new HttpParams().set('limit', '50');
    if (this.statusFilter()) ordParams = ordParams.set('status', this.statusFilter());
    if (this.search().trim()) ordParams = ordParams.set('search', this.search().trim());

    try {
      const [ordRes, invRes] = await Promise.all([
        firstValueFrom(this.http.get<ApiResponse<PaginatedResult<Order>>>(`${this.api}/orders`, { params: ordParams })),
        firstValueFrom(this.http.get<ApiResponse<PaginatedResult<InventoryItem>>>(`${this.api}/inventory`, { params: new HttpParams().set('limit', '100') })),
      ]);
      this.orders.set(ordRes.data.items);
      this.products.set(invRes.data.items);
    } catch (err) {
      this.error.set(extractErrorMessage(err, 'Failed to load orders'));
    } finally {
      this.loading.set(false);
    }
  }

  async createOrder(): Promise<void> {
    const items = this.lines()
      .filter((l) => l.inventoryId && Number(l.quantity) > 0)
      .map((l) => ({ inventoryId: Number(l.inventoryId), quantity: Number(l.quantity) }));

    if (items.length === 0) {
      this.toast.error('Add at least one SKU line item');
      return;
    }

    this.submitting.set(true);
    try {
      await firstValueFrom(this.http.post(`${this.api}/orders`, { items, notes: this.notes.trim() || null }));
      this.toast.success('Order placed successfully — stock reserved');
      this.createOpen.set(false);
      this.notes = '';
      this.lines.set([{ inventoryId: '', quantity: 1 }]);
      await this.load();
    } catch (err) {
      this.toast.error(extractErrorMessage(err, 'Failed to place order'));
    } finally {
      this.submitting.set(false);
    }
  }

  async updateStatus(orderId: number, status: OrderStatus): Promise<void> {
    try {
      await firstValueFrom(this.http.patch(`${this.api}/orders/${orderId}/status`, { status }));
      this.toast.success(`Order updated to ${status}`);
      await this.load();
    } catch (err) {
      this.toast.error(extractErrorMessage(err, 'Failed to update order status'));
    }
  }
}
