import { Component, inject, signal, type OnInit } from '@angular/core';
import { Auth, type CurrentUser } from '../../../core/auth';
import { Router } from '@angular/router';

@Component({
  imports: [],
  selector: 'app-dashboard',
  styleUrl: './dashboard.scss',
  templateUrl: './dashboard.html',
})
export class Dashboard implements OnInit {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  protected readonly currentUser = signal<CurrentUser | null>(null);

  ngOnInit() {
    this.auth.getCurrentUser().subscribe({
      next: (user) => this.currentUser.set(user),
      error: (error) => {
        if (error.status === 401) {
          this.router.navigate(['/login']);
        } else {
          console.error('Nie udało się pobrać użytkownika:', error);
        }
      },
    });
  }

  logout() {
    this.auth.logout().subscribe({
      next: () => this.router.navigate(['/login']),
      error: (error) => console.error('Błąd wylogowania:', error),
    });
  }
}
