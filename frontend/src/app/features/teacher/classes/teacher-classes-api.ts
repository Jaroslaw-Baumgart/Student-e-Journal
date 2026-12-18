import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export type TeacherClass = {
  id: number;
  schoolClass: {
    id: number;
    name: string;
  };
  subject: {
    id: number;
    name: string;
  };
  studentCount: number;
};

@Service()
export class TeacherClassesApi {
  private readonly http = inject(HttpClient);

  getClasses() {
    return this.http.get<TeacherClass[]>('/api/teacher/classes');
  }
}
