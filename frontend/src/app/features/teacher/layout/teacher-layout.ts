import { Component, inject, signal, type OnInit } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Auth, type CurrentUser } from '../../../core/auth';

type TeacherLayoutState =
  { status: 'loading' } | { status: 'ready'; user: CurrentUser } | { status: 'error' };

@Component({
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  selector: 'app-teacher-layout',
  styleUrl: './teacher-layout.scss',
  templateUrl: './teacher-layout.html',
})
export class TeacherLayout implements OnInit {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  protected readonly state = signal<TeacherLayoutState>({ status: 'loading' });

  ngOnInit() {
    this.auth.getCurrentUser().subscribe({
      next: (user) => {
        if (user.role !== 'teacher') {
          this.router.navigate(['/student']);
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
