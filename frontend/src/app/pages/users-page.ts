import { HttpClient, HttpParams } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../core/auth.service';
import type { ApiResponse, PaginatedResult, User, UserStatus } from '../core/models';
import { ToastService } from '../core/toast.service';
import { ROLE_LABELS, ROLE_STYLES, USER_STATUS_STYLES, extractErrorMessage, formatDate } from '../core/utils';

@Component({
  selector: 'app-users-page',
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Partner Approvals</h1>
          <p class="text-sm text-slate-500 dark:text-slate-400">
            Approve or reject incoming dealer and distributor onboarding requests.
          </p>
        </div>
        <div class="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1">
          @for (st of filterOptions; track st) {
            <button
              type="button"
              (click)="setFilter(st)"
              [class]="statusFilter() === st
                ? 'rounded-lg px-3 py-1.5 text-xs font-semibold capitalize bg-indigo-600 text-white'
                : 'rounded-lg px-3 py-1.5 text-xs font-semibold capitalize text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'"
            >
              {{ st || 'All' }}
            </button>
          }
        </div>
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
            @for (i of [1, 2, 3, 4, 5]; track i) {
              <div class="h-10 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse"></div>
            }
          </div>
        } @else if (users().length === 0) {
          <p class="px-5 py-12 text-center text-sm text-slate-500">No partner accounts match the selected filter.</p>
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead class="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-left text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th class="px-5 py-3.5 font-semibold">Partner</th>
                  <th class="px-5 py-3.5 font-semibold">Company / Region</th>
                  <th class="px-5 py-3.5 font-semibold">Role</th>
                  <th class="px-5 py-3.5 font-semibold">Status</th>
                  <th class="px-5 py-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                @for (u of users(); track u.id) {
                  <tr class="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td class="px-5 py-3.5">
                      <p class="font-semibold text-slate-900 dark:text-white">{{ u.name }}</p>
                      <p class="text-xs text-slate-500">{{ u.email }}</p>
                    </td>
                    <td class="px-5 py-3.5">
                      <p class="text-slate-800 dark:text-slate-200">{{ u.companyName || '—' }}</p>
                      <p class="text-xs text-slate-500">{{ u.region || 'Unassigned' }} • Joined {{ fmtDate(u.createdAt) }}</p>
                    </td>
                    <td class="px-5 py-3.5">
                      <span [class]="'inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ' + roleStyles[u.role]">
                        {{ roleLabels[u.role] }}
                      </span>
                    </td>
                    <td class="px-5 py-3.5">
                      <span [class]="'inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ' + statusStyles[u.status]">
                        {{ u.status }}
                      </span>
                    </td>
                    <td class="px-5 py-3.5 text-right">
                      @if (u.id === auth.user()?.id) {
                        <span class="text-xs text-slate-400">Current session</span>
                      } @else {
                        <div class="inline-flex items-center gap-1.5">
                          @if (u.status !== 'approved') {
                            <button type="button" (click)="updateStatus(u, 'approved')" class="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700">
                              Approve
                            </button>
                          }
                          @if (u.status !== 'rejected') {
                            <button type="button" (click)="updateStatus(u, 'rejected')" class="rounded-lg border border-amber-300 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:border-amber-700 dark:text-amber-300">
                              Reject
                            </button>
                          }
                          <button type="button" (click)="remove(u)" class="rounded-lg px-2 py-1 text-xs font-semibold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50">
                            Delete
                          </button>
                        </div>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    </div>
  `,
})
export class UsersPage implements OnInit {
  private readonly http = inject(HttpClient);
  readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly api = environment.apiUrl;

  readonly fmtDate = formatDate;
  readonly roleLabels = ROLE_LABELS;
  readonly roleStyles = ROLE_STYLES;
  readonly statusStyles = USER_STATUS_STYLES;
  readonly filterOptions: Array<'' | UserStatus> = ['', 'pending', 'approved', 'rejected'];

  readonly users = signal<User[]>([]);
  readonly statusFilter = signal<'' | UserStatus>('');
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  setFilter(status: '' | UserStatus): void {
    this.statusFilter.set(status);
    void this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    let params = new HttpParams().set('limit', '50');
    if (this.statusFilter()) params = params.set('status', this.statusFilter());

    try {
      const res = await firstValueFrom(
        this.http.get<ApiResponse<PaginatedResult<User>>>(`${this.api}/users`, { params })
      );
      this.users.set(res.data.items);
    } catch (err) {
      this.error.set(extractErrorMessage(err, 'Failed to load partners'));
    } finally {
      this.loading.set(false);
    }
  }

  async updateStatus(target: User, status: UserStatus): Promise<void> {
    try {
      await firstValueFrom(this.http.patch(`${this.api}/users/${target.id}/status`, { status }));
      this.toast.success(`${target.name} marked as ${status}`);
      await this.load();
    } catch (err) {
      this.toast.error(extractErrorMessage(err, 'Failed to update user status'));
    }
  }

  async remove(target: User): Promise<void> {
    if (!window.confirm(`Delete partner account "${target.email}"?`)) return;
    try {
      await firstValueFrom(this.http.delete(`${this.api}/users/${target.id}`));
      this.toast.success('Partner account deleted');
      await this.load();
    } catch (err) {
      this.toast.error(extractErrorMessage(err, 'Failed to delete user'));
    }
  }
}
