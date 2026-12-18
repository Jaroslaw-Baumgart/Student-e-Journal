import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export type Grade = {
  id: number;
  value: number;
  date: string;
  description: string | null;
  author: {
    id: number;
    name: string;
    surname: string;
  };
};

export type SubjectGrades = {
  subject: {
    id: number;
    name: string;
  };
  average: number | null;
  grades: Grade[];
};

@Service()
export class GradesApi {
  private readonly http = inject(HttpClient);

  getGrades() {
    return this.http.get<SubjectGrades[]>('/api/student/grades');
  }
}
