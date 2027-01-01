import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { extractErrorMessage } from '../core/utils';

@Component({
  selector: 'app-signup-page',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
      <div class="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 shadow-sm">
        <div class="flex items-center gap-2.5 mb-6">
          <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" /><path d="m3.3 7 8.7 5 8.7-5" /><path d="M12 22V12" /></svg>
          </div>
          <span class="text-lg font-bold text-slate-900 dark:text-white">DistriFlow</span>
        </div>

        @if (successMessage(); as msg) {
          <div class="text-center py-6 space-y-4">
            <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 text-2xl">
              ✓
            </div>
            <h1 class="text-xl font-bold text-slate-900 dark:text-white">Onboarding Request Submitted</h1>
            <p class="text-sm text-slate-600 dark:text-slate-400">{{ msg }}</p>
            <a routerLink="/login" class="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
              ← Back to Sign In
            </a>
          </div>
        } @else {
          <h1 class="text-2xl font-bold text-slate-900 dark:text-white">Partner Onboarding</h1>
          <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
            New accounts require administrator approval before accessing the portal.
          </p>

          <form (ngSubmit)="submit()" class="mt-6 space-y-4">
            @if (error(); as err) {
              <div class="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm text-rose-700 dark:text-rose-200">
                {{ err }}
              </div>
            }

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
                <input name="name" required [(ngModel)]="name" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white" />
              </div>
              <div>
                <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Partner Role</label>
                <select name="role" [(ngModel)]="role" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white">
                  <option value="dealer">Dealer</option>
                  <option value="distributor">Distributor</option>
                </select>
              </div>
            </div>

            <div>
              <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Work Email</label>
              <input name="email" type="email" required [(ngModel)]="email" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white" />
            </div>

            <div>
              <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Password (min 6 characters)</label>
              <input name="password" type="password" minlength="6" required [(ngModel)]="password" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white" />
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Company Name</label>
                <input name="companyName" [(ngModel)]="companyName" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white" />
              </div>
              <div>
                <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Region</label>
                <input name="region" [(ngModel)]="region" placeholder="e.g. West Coast" class="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white" />
              </div>
            </div>

            <button
              type="submit"
              [disabled]="submitting()"
              class="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {{ submitting() ? 'Submitting...' : 'Submit Onboarding Request' }}
            </button>
          </form>

          <p class="mt-5 text-center text-sm text-slate-500 dark:text-slate-400">
            Already approved? <a routerLink="/login" class="font-semibold text-indigo-600 dark:text-indigo-400">Sign in</a>
          </p>
        }
      </div>
    </div>
  `,
})
export class SignupPage {
  private readonly auth = inject(AuthService);

  name = '';
  email = '';
  password = '';
  role: 'dealer' | 'distributor' = 'dealer';
  companyName = '';
  phone = '';
  region = '';

  readonly error = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly submitting = signal(false);

  async submit(): Promise<void> {
    this.error.set(null);
    this.submitting.set(true);
    try {
      const msg = await this.auth.signup({
        name: this.name,
        email: this.email,
        password: this.password,
        role: this.role,
        companyName: this.companyName.trim() || undefined,
        phone: this.phone.trim() || undefined,
        region: this.region.trim() || undefined,
      });
      this.successMessage.set(msg);
    } catch (err) {
      this.error.set(extractErrorMessage(err, 'Unable to submit onboarding request'));
    } finally {
      this.submitting.set(false);
    }
  }
}
