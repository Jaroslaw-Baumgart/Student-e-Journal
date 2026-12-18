import { Service, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export type TimetableEntry = {
  id: number;
  dayOfWeek: number;
  lessonNumber: number;
  time: {
    start: string;
    end: string;
  } | null;
  subject: string;
  teacher: {
    name: string;
    surname: string;
  };
};

@Service()
export class TimetableApi {
  private readonly http = inject(HttpClient);

  getTimetable() {
    return this.http.get<TimetableEntry[]>('/api/student/timetable');
  }
}
