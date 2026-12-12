import { Service, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export interface CurrentUser {
  id: number;
  name: string;
  surname: string;
  role: 'student' | 'teacher';
  class_id: number | null;
}

@Service()
export class Auth {
  private readonly http = inject(HttpClient);

  login(email: string, password: string) {
    return this.http.post<{ message: string }>('/auth/login', {
      email,
      password,
    });
  }

  getCurrentUser() {
    return this.http.get<CurrentUser>('/auth/me');
  }

  logout() {
    return this.http.post<void>('/auth/logout', {});
  }
}
