import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Health } from './core/health';

@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('student-journal');
  protected readonly status = signal('Nie sprawdzono');
  private readonly health = inject(Health);
  checkHealth() {
    this.health.checkHealth().subscribe({
      next: (response) => this.status.set(response.status),
      error: (error) => this.status.set('Błąd'),
    });
  }
}
