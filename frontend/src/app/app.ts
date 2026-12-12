import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Health } from './core/health';
import { Student, type DemoStudent } from './core/student';

@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  private readonly health = inject(Health);
  private readonly studentService = inject(Student);

  protected readonly title = signal('student-journal');
  protected readonly status = signal('Nie sprawdzono');
  protected readonly demoStudent = signal<DemoStudent | null>(null);

  checkHealth() {
    this.health.checkHealth().subscribe({
      next: (response) => this.status.set(response.status),
      error: (error) => this.status.set('Błąd'),
    });
  }

  loadStudent() {
    this.studentService.getDemoStudent().subscribe({
      next: (response) => this.demoStudent.set(response),
      error: (error) => console.error(error),
    });
  }
}
