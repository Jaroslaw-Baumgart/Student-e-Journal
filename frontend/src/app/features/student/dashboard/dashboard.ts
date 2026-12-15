import { Component, computed, inject, signal, type OnInit } from '@angular/core';
import { StudentLayout } from '../layout/student-layout';
import { GradesApi, type SubjectGrades } from '../grades/grades-api';
import { RouterLink } from '@angular/router';

type RecentGradesState =
  { status: 'loading' } | { status: 'ready'; subjects: SubjectGrades[] } | { status: 'error' };

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard implements OnInit {
  private readonly layout = inject(StudentLayout);
  private readonly gradesApi = inject(GradesApi);

  protected readonly subjectGrades = signal<RecentGradesState>({ status: 'loading' });

  ngOnInit() {
    this.gradesApi.getGrades().subscribe({
      next: (data) => this.subjectGrades.set({ status: 'ready', subjects: data }),
      error: (error) => {
        console.error('Nie udało się pobrać ocen:', error);
        this.subjectGrades.set({ status: 'error' });
      },
    });
  }

  protected readonly recentGrades = computed(() => {
    const state = this.subjectGrades();
    if (state.status !== 'ready') return [];

    return state.subjects
      .map((item) => ({
        subjectId: item.subject.id,
        subjectName: item.subject.name,
        grades: [...item.grades]
          .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
          .slice(0, 3),
      }))
      .filter((item) => item.grades.length > 0)
      .sort((a, b) => {
        const dateA = Date.parse(a.grades[0]!.date);
        const dateB = Date.parse(b.grades[0]!.date);

        return dateB - dateA;
      })
      .slice(0, 3);
  });

  protected readonly userName = computed(() => {
    const state = this.layout.state();
    return state.status === 'ready' ? state.user.name : '';
  });
}
