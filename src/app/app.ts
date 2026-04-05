import { CommonModule } from '@angular/common';
import { Component, OnDestroy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Observable, Subscription } from 'rxjs';
import { DataService } from './services/data.service';
import { UserRole } from './models/transaction.model';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet],
  template: `
    <header class="app-header container py-3 " >
      <nav class="header-surface" aria-label="Primary">
        <div class="header-inner">
          <div class="header-brand">
            <div class="brand-mark" aria-hidden="true"></div>
            <div class="header-brand-text">
              <span class="header-title">Finance Dashboard</span>
            </div>
          </div>

          <div class="header-divider d-none d-md-block" aria-hidden="true"></div>

          <div class="header-actions">
            <div class="header-field">
              <label class="header-label" for="header-role-select">Role</label>
              <select
                id="header-role-select"
                class="form-select form-select-sm role-select"
                [value]="role$ | async"
                (change)="onRoleChange($any($event.target).value)"
                aria-label="Select user role"
              >
                <option value="Viewer">Viewer</option>
                <option value="Admin">Admin</option>
              </select>
            </div>

            <button
              type="button"
              class="btn btn-sm header-btn"
              (click)="toggleTheme()"
              [attr.aria-label]="(darkMode$ | async) ? 'Switch to light theme' : 'Switch to dark theme'"
            >
              {{ (darkMode$ | async) ? 'Light theme' : 'Dark theme' }}
            </button>
          </div>
        </div>
      </nav>
    </header>

    <main class="container pb-5 ui-app-main">
      <router-outlet />
    </main>
  `,
  styleUrl: './app.css',
})
export class App implements OnDestroy {
  readonly role$!: Observable<UserRole>;
  readonly darkMode$!: Observable<boolean>;

  private readonly subs = new Subscription();

  constructor(private readonly data: DataService) {
    this.role$ = this.data.role$;
    this.darkMode$ = this.data.darkMode$;

    this.subs.add(
      this.darkMode$.subscribe((isDark) => {
        const theme = isDark ? 'dark' : 'light';
        // html: variables + selectors apply app-wide (Bootstrap tables, header, etc.)
        document.documentElement.dataset['theme'] = theme;
        document.body.dataset['theme'] = theme;
      }),
    );
  }

  onRoleChange(role: UserRole): void {
    if (role !== 'Viewer' && role !== 'Admin') return;
    this.data.setRole(role);
  }

  toggleTheme(): void {
    this.data.toggleDarkMode();
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }
}
