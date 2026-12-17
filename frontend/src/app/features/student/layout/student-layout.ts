import { Component, inject, signal, type OnInit } from '@angular/core';
import { Auth, type CurrentUser } from '../../../core/auth';
import { Router, RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';

type StudentLayoutState =
  { status: 'loading' } | { status: 'ready'; user: CurrentUser } | { status: 'error' };

@Component({
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  selector: 'app-student-layout',
  styleUrl: './student-layout.scss',
  templateUrl: './student-layout.html',
})
export class StudentLayout implements OnInit {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  readonly state = signal<StudentLayoutState>({ status: 'loading' });

  ngOnInit() {
    this.auth.getCurrentUser().subscribe({
      next: (user) => {
        if (user.role !== 'student') {
          this.router.navigate(['/teacher']);
          return;
        }

        this.state.set({ status: 'ready', user });
      },
      error: (error) => {
        if (error.status === 401) {
          this.router.navigate(['/login']);
        } else {
          console.error('Nie udało się pobrać użytkownika:', error);
          this.state.set({ status: 'error' });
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
