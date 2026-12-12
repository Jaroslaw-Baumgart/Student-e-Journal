import { Service, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export interface DemoStudent {
  id: number;
  name: string;
  surname: string;
  schoolClass: {
    id: number;
    name: string;
  } | null;
}

@Service()
export class Student {
  private readonly http = inject(HttpClient);

  getDemoStudent() {
    return this.http.get<DemoStudent>('/demo/student');
  }
}
