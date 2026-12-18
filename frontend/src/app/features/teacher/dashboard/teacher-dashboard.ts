import { Component, computed, inject, signal, type OnInit } from '@angular/core';
import { TeacherLayout } from '../layout/teacher-layout';
import { TimetableApi, type TimetableEntry } from '../timetable/timetable-api';
import { RouterLink } from '@angular/router';

type TimetableState =
  { status: 'loading' } | { status: 'ready'; lessons: TimetableEntry[] } | { status: 'error' };

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink],
  templateUrl: './teacher-dashboard.html',
  styleUrl: './teacher-dashboard.scss',
})
export class TeacherDashboard implements OnInit {
  private readonly layout = inject(TeacherLayout);
  private readonly timetableApi = inject(TimetableApi);

  protected readonly timetable = signal<TimetableState>({ status: 'loading' });

  ngOnInit() {
    this.timetableApi.getTimetable().subscribe({
      next: (data) => this.timetable.set({ status: 'ready', lessons: data }),
      error: (error) => {
        console.error('Nie udało się pobrać planu lekcji:', error);
        this.timetable.set({ status: 'error' });
      },
    });
  }

  protected readonly todayLessons = computed(() => {
    const state = this.timetable();
    if (state.status !== 'ready') return [];

    const today = new Date().getDay() || 7;
    const todaysLessons = state.lessons.filter((lesson) => lesson.dayOfWeek === today);

    return todaysLessons.sort((a, b) => a.lessonNumber - b.lessonNumber);
  });

  protected readonly todayClasses = computed(() => {
    const seen = new Set<string>();
    return this.todayLessons().filter((lesson) => {
      const key = JSON.stringify([lesson.schoolClass.id, lesson.subject]);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, 3);
  });

  protected readonly userName = computed(() => {
    const state = this.layout.state();
    return state.status === 'ready' ? state.user.name : '';
  });
}
