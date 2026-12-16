import { Component, computed, inject, signal, type OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { TimetableApi, type TimetableEntry } from './timetable-api';

type TimetableState =
  { status: 'loading' } | { status: 'ready'; timetable: TimetableEntry[] } | { status: 'error' };

@Component({
  imports: [],
  selector: 'app-timetable',
  styleUrl: './timetable.scss',
  templateUrl: './timetable.html',
})
export class Timetable implements OnInit {
  private readonly timetableApi = inject(TimetableApi);
  private readonly router = inject(Router);

  protected readonly state = signal<TimetableState>({ status: 'loading' });
  protected readonly selectedLesson = signal<TimetableEntry | null>(null);

  protected readonly days = [
    { number: 1, name: 'Poniedziałek' },
    { number: 2, name: 'Wtorek' },
    { number: 3, name: 'Środa' },
    { number: 4, name: 'Czwartek' },
    { number: 5, name: 'Piątek' },
  ];

  protected readonly lessonNumbers = computed(() => {
    const state = this.state();
    const lastLesson = state.status === 'ready'
      ? state.timetable.reduce((max, entry) => Math.max(max, entry.lessonNumber), 8)
      : 8;
    return Array.from({ length: lastLesson }, (_, index) => index + 1);
  });

  ngOnInit() {
    this.timetableApi.getTimetable().subscribe({
      next: (timetable) => this.state.set({ status: 'ready', timetable }),
      error: (error) => {
        if (error.status === 401) {
          this.router.navigate(['/login']);
        } else {
          console.error('Nie udało się pobrać planu:', error);
          this.state.set({ status: 'error' });
        }
      },
    });
  }

  protected getLessonTime(lessonNumber: number) {
    const timetableState = this.state();
    if (timetableState.status !== 'ready') return null;

    return (
      timetableState.timetable.find(
        (entry) => entry.lessonNumber === lessonNumber && entry.time !== null,
      )?.time ?? null
    );
  }

  protected getLesson(day: number, lessonNumber: number) {
    const timetableState = this.state();

    if (timetableState.status !== 'ready') {
      return undefined;
    }
    return timetableState.timetable.find(
      (entry) => entry.dayOfWeek === day && entry.lessonNumber === lessonNumber,
    );
  }

  protected getDayName(dayNumber: number) {
    return this.days.find((day) => day.number === dayNumber)?.name ?? 'Nieznany dzień';
  }
}
