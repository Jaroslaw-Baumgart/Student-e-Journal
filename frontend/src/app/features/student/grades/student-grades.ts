import { Component, inject, signal, type OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { GradesApi, type Grade, type SubjectGrades } from './student-grades-api';
import { DatePipe, DecimalPipe } from '@angular/common';

type GradesState =
  { status: 'loading' } | { status: 'ready'; subjects: SubjectGrades[] } | { status: 'error' };

@Component({
  imports: [DatePipe, DecimalPipe],
  selector: 'app-grades',
  styleUrl: './student-grades.scss',
  templateUrl: './student-grades.html',
})
export class Grades implements OnInit {
  private readonly gradesApi = inject(GradesApi);
  private readonly router = inject(Router);

  protected readonly state = signal<GradesState>({ status: 'loading' });
  protected readonly selectedGrade = signal<Grade | null>(null);

  ngOnInit() {
    this.gradesApi.getGrades().subscribe({
      next: (subjects) => this.state.set({ status: 'ready', subjects }),
      error: (error) => {
        if (error.status === 401) {
          this.router.navigate(['/login']);
        } else {
          console.error('Nie udało się pobrać ocen:', error);
          this.state.set({ status: 'error' });
        }
      },
    });
  }
}
