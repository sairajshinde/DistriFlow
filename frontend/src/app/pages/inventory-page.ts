import { HttpClient, HttpParams } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../core/auth.service';
import type { ApiResponse, DocumentRecord, InventoryItem, PaginatedResult } from '../core/models';
import { ToastService } from '../core/toast.service';
import { extractErrorMessage, formatCurrency, formatDate, formatFileSize } from '../core/utils';

@Component({
  selector: 'app-inventory-page',
  imports: [FormsModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Inventory Catalog</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">Browse SKUs, monitor reorder thresholds, and manage product spec sheets.</p>
        </div>
        @if (canManage()) {
          <button type="button" (click)="openCreate()" class="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
            + Add SKU
          </button>
        }
      </div>

      <div class="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <input
          [ngModel]="search()"
          (ngModelChange)="onSearch($event)"
          placeholder="Search by SKU or product name..."
          class="flex-1 min-w-[200px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
        />
        <select [ngModel]="category()" (ngModelChange)="category.set($event); load()" class="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 text-sm text-slate-900 dark:text-white">
          <option value="">All Categories</option>
          @for (cat of categories(); track cat) {
            <option [value]="cat">{{ cat }}</option>
          }
        </select>
        <label class="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
          <input type="checkbox" [ngModel]="lowStockOnly()" (ngModelChange)="lowStockOnly.set($event); load()" class="rounded border-slate-300 text-indigo-600" />
          Low stock only
        </label>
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
        } @else if (items().length === 0) {
          <p class="px-5 py-12 text-center text-sm text-slate-500">No matching SKUs found.</p>
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead class="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-left text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th class="px-5 py-3.5 font-semibold">SKU / Product</th>
                  <th class="px-5 py-3.5 font-semibold">Category</th>
                  <th class="px-5 py-3.5 font-semibold text-right">Stock</th>
                  <th class="px-5 py-3.5 font-semibold text-right">Unit Price</th>
                  <th class="px-5 py-3.5 font-semibold text-center">Docs</th>
                  <th class="px-5 py-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                @for (item of items(); track item.id) {
                  <tr class="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td class="px-5 py-3.5">
                      <p class="font-semibold text-slate-900 dark:text-white">{{ item.productName }}</p>
                      <p class="text-xs text-slate-500">{{ item.sku }}</p>
                    </td>
                    <td class="px-5 py-3.5 text-slate-600 dark:text-slate-300">{{ item.category }}</td>
                    <td class="px-5 py-3.5 text-right">
                      <span [class]="item.quantity <= item.reorderLevel
                        ? 'inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                        : 'inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'">
                        {{ item.quantity }} {{ item.unit }}
                      </span>
                    </td>
                    <td class="px-5 py-3.5 text-right font-semibold text-slate-900 dark:text-white">{{ fmtCurrency(item.unitPrice) }}</td>
                    <td class="px-5 py-3.5 text-center">
                      <button type="button" (click)="openDocs(item)" class="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">
                        📎 {{ item.documents?.length ?? 0 }}
                      </button>
                    </td>
                    <td class="px-5 py-3.5 text-right">
                      @if (canManage()) {
                        <div class="inline-flex items-center gap-1.5">
                          <button type="button" (click)="openEdit(item)" class="rounded-lg px-2 py-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60">Edit</button>
                          <button type="button" (click)="remove(item)" class="rounded-lg px-2 py-1 text-xs font-medium text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/60">Delete</button>
                        </div>
                      } @else {
                        <span class="text-xs text-slate-400">Read-only</span>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>

      @if (formOpen()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div class="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-2xl">
            <h2 class="text-lg font-bold text-slate-900 dark:text-white">
              {{ editing() ? 'Edit ' + editing()?.sku : 'Add New Inventory SKU' }}
            </h2>
            <form (ngSubmit)="save()" class="space-y-4">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">SKU Code</label>
                  <input name="sku" required [(ngModel)]="form.sku" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white" />
                </div>
                <div>
                  <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Category</label>
                  <input name="category" required [(ngModel)]="form.category" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white" />
                </div>
              </div>
              <div>
                <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Product Name</label>
                <input name="productName" required [(ngModel)]="form.productName" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white" />
              </div>
              <div>
                <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Description</label>
                <textarea name="description" rows="2" [(ngModel)]="form.description" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"></textarea>
              </div>
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div><label class="block text-xs text-slate-500 mb-1">Quantity</label><input name="quantity" type="number" min="0" required [(ngModel)]="form.quantity" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" /></div>
                <div><label class="block text-xs text-slate-500 mb-1">Reorder At</label><input name="reorderLevel" type="number" min="0" required [(ngModel)]="form.reorderLevel" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" /></div>
                <div><label class="block text-xs text-slate-500 mb-1">Price (USD)</label><input name="unitPrice" type="number" min="0.01" step="0.01" required [(ngModel)]="form.unitPrice" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" /></div>
                <div><label class="block text-xs text-slate-500 mb-1">Unit</label><input name="unit" required [(ngModel)]="form.unit" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm" /></div>
              </div>
              <div class="flex justify-end gap-2 pt-2">
                <button type="button" (click)="formOpen.set(false)" class="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm">Cancel</button>
                <button type="submit" [disabled]="saving()" class="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
                  {{ saving() ? 'Saving...' : editing() ? 'Save Changes' : 'Create SKU' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      @if (docsProduct(); as dp) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div class="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-2xl">
            <div class="flex justify-between items-start">
              <div>
                <h2 class="text-lg font-bold text-slate-900 dark:text-white">Documents — {{ dp.sku }}</h2>
                <p class="text-xs text-slate-500">{{ dp.productName }}</p>
              </div>
              <button type="button" (click)="docsProduct.set(null)" class="text-slate-400">✕</button>
            </div>
            @if (canManage()) {
              <label class="flex cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 p-4 text-sm font-medium text-slate-600 dark:text-slate-300 hover:border-indigo-500">
                <span>{{ uploading() ? 'Uploading...' : 'Upload brochure, spec sheet, or CSV' }}</span>
                <input type="file" class="hidden" [disabled]="uploading()" (change)="onFileSelected($event)" />
              </label>
            }
            @if (docsLoading()) {
              <div class="h-20 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse"></div>
            } @else if (docs().length === 0) {
              <p class="py-6 text-center text-sm text-slate-500">No documents attached to this SKU yet.</p>
            } @else {
              <ul class="divide-y divide-slate-100 dark:divide-slate-800">
                @for (doc of docs(); track doc.id) {
                  <li class="flex items-center justify-between gap-3 py-3">
                    <div class="min-w-0">
                      <p class="truncate text-sm font-medium text-slate-900 dark:text-white">{{ doc.originalName }}</p>
                      <p class="text-xs text-slate-500">{{ fmtSize(doc.fileSize) }} • {{ fmtDate(doc.createdAt) }}</p>
                    </div>
                    <div class="flex items-center gap-2">
                      <button type="button" (click)="downloadDoc(doc)" class="text-xs font-semibold text-indigo-600 dark:text-indigo-400">Download</button>
                      @if (canManage()) {
                        <button type="button" (click)="deleteDoc(doc)" class="text-xs font-semibold text-rose-500">Delete</button>
                      }
                    </div>
                  </li>
                }
              </ul>
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class InventoryPage implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly api = environment.apiUrl;

  readonly fmtCurrency = formatCurrency;
  readonly fmtDate = formatDate;
  readonly fmtSize = formatFileSize;

  readonly items = signal<InventoryItem[]>([]);
  readonly categories = signal<string[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly search = signal('');
  readonly category = signal('');
  readonly lowStockOnly = signal(false);

  readonly formOpen = signal(false);
  readonly editing = signal<InventoryItem | null>(null);
  readonly saving = signal(false);

  readonly docsProduct = signal<InventoryItem | null>(null);
  readonly docs = signal<DocumentRecord[]>([]);
  readonly docsLoading = signal(false);
  readonly uploading = signal(false);

  readonly canManage = computed(() => {
    const role = this.auth.user()?.role;
    return role === 'admin' || role === 'distributor';
  });

  form = { sku: '', productName: '', category: 'General', description: '', quantity: 0, reorderLevel: 20, unitPrice: 0, unit: 'pcs' };
  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  onSearch(val: string): void {
    this.search.set(val);
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => void this.load(), 200);
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    let params = new HttpParams().set('limit', '50');
    if (this.search().trim()) params = params.set('search', this.search().trim());
    if (this.category()) params = params.set('category', this.category());
    if (this.lowStockOnly()) params = params.set('lowStock', 'true');

    try {
      const [listRes, catRes] = await Promise.all([
        firstValueFrom(this.http.get<ApiResponse<PaginatedResult<InventoryItem>>>(`${this.api}/inventory`, { params })),
        firstValueFrom(this.http.get<ApiResponse<string[]>>(`${this.api}/inventory/categories`)),
      ]);
      this.items.set(listRes.data.items);
      this.categories.set(catRes.data);
    } catch (err) {
      this.error.set(extractErrorMessage(err, 'Failed to load inventory catalog'));
    } finally {
      this.loading.set(false);
    }
  }

  openCreate(): void {
    this.editing.set(null);
    this.form = { sku: '', productName: '', category: 'General', description: '', quantity: 0, reorderLevel: 20, unitPrice: 1, unit: 'pcs' };
    this.formOpen.set(true);
  }

  openEdit(item: InventoryItem): void {
    this.editing.set(item);
    this.form = {
      sku: item.sku,
      productName: item.productName,
      category: item.category,
      description: item.description || '',
      quantity: item.quantity,
      reorderLevel: item.reorderLevel,
      unitPrice: item.unitPrice,
      unit: item.unit,
    };
    this.formOpen.set(true);
  }

  async save(): Promise<void> {
    this.saving.set(true);
    const payload = {
      ...this.form,
      sku: this.form.sku.toUpperCase(),
      description: this.form.description || null,
      quantity: Number(this.form.quantity),
      reorderLevel: Number(this.form.reorderLevel),
      unitPrice: Number(this.form.unitPrice),
    };
    try {
      const current = this.editing();
      if (current) {
        await firstValueFrom(this.http.put(`${this.api}/inventory/${current.id}`, payload));
        this.toast.success('SKU updated');
      } else {
        await firstValueFrom(this.http.post(`${this.api}/inventory`, payload));
        this.toast.success('SKU added to catalog');
      }
      this.formOpen.set(false);
      await this.load();
    } catch (err) {
      this.toast.error(extractErrorMessage(err, 'Failed to save SKU'));
    } finally {
      this.saving.set(false);
    }
  }

  async remove(item: InventoryItem): Promise<void> {
    if (!window.confirm(`Delete "${item.productName}" (${item.sku})?`)) return;
    try {
      await firstValueFrom(this.http.delete(`${this.api}/inventory/${item.id}`));
      this.toast.success('SKU deleted');
      await this.load();
    } catch (err) {
      this.toast.error(extractErrorMessage(err, 'Failed to delete SKU'));
    }
  }

  async openDocs(item: InventoryItem): Promise<void> {
    this.docsProduct.set(item);
    this.docsLoading.set(true);
    try {
      const res = await firstValueFrom(
        this.http.get<ApiResponse<DocumentRecord[]>>(`${this.api}/documents/product/${item.id}`)
      );
      this.docs.set(res.data);
    } catch (err) {
      this.toast.error(extractErrorMessage(err, 'Failed to load product documents'));
    } finally {
      this.docsLoading.set(false);
    }
  }

  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    const dp = this.docsProduct();
    if (!file || !dp) return;
    this.uploading.set(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('productId', String(dp.id));
      await firstValueFrom(this.http.post(`${this.api}/documents`, fd));
      this.toast.success(`Uploaded ${file.name}`);
      const res = await firstValueFrom(
        this.http.get<ApiResponse<DocumentRecord[]>>(`${this.api}/documents/product/${dp.id}`)
      );
      this.docs.set(res.data);
      await this.load();
    } catch (err) {
      this.toast.error(extractErrorMessage(err, 'Upload failed'));
    } finally {
      this.uploading.set(false);
      input.value = '';
    }
  }

  async downloadDoc(doc: DocumentRecord): Promise<void> {
    try {
      const blob = await firstValueFrom(
        this.http.get(`${this.api}/documents/${doc.id}/download`, { responseType: 'blob' })
      );
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.originalName;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      this.toast.error(extractErrorMessage(err, 'Download failed'));
    }
  }

  async deleteDoc(doc: DocumentRecord): Promise<void> {
    try {
      await firstValueFrom(this.http.delete(`${this.api}/documents/${doc.id}`));
      this.docs.update((list) => list.filter((d) => d.id !== doc.id));
      this.toast.success('Document removed');
    } catch (err) {
      this.toast.error(extractErrorMessage(err, 'Failed to remove document'));
    }
  }
}
