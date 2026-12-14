import { Component, computed, inject } from '@angular/core';
import { StudentLayout } from '../layout/student-layout';

@Component({
  selector: 'app-dashboard',
  imports: [],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  private readonly layout = inject(StudentLayout);
  protected readonly userName = computed(() => {
    const state = this.layout.state();
    return state.status === 'ready' ? state.user.name : '';
  });
}
