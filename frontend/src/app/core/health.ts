import { Service, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Service()
export class Health {
  private readonly http = inject(HttpClient);
  checkHealth() {
    return this.http.get<{ status: string }>('/health');
  }
}
