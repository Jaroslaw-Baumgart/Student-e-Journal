import { Component, computed, inject, signal, type OnInit } from '@angular/core';
import { TeacherClassesApi, type TeacherClass } from './teacher-classes-api';
import { RouterLink } from '@angular/router';

type TeacherClassesState =
  { status: 'loading' } | { status: 'ready'; classes: TeacherClass[] } | { status: 'error' };

@Component({
  imports: [RouterLink],
  selector: 'app-teacher-classes',
  styleUrl: './teacher-classes.scss',
  templateUrl: './teacher-classes.html',
})
export class TeacherClasses implements OnInit {
  private readonly teacherClassesApi = inject(TeacherClassesApi);

  protected readonly teacherClasses = signal<TeacherClassesState>({ status: 'loading' });

  protected readonly classGroups = computed(() => {
    const state = this.teacherClasses();
    if (state.status !== 'ready') return [];

    const groups = new Map<string, TeacherClass[]>();
    for (const assignment of state.classes) {
      const year = assignment.schoolClass.name.trim().match(/^\d+/)?.[0] ?? 'Pozostałe';
      const group = groups.get(year) ?? [];
      group.push(assignment);
      groups.set(year, group);
    }
    return [...groups.entries()]
      .sort(([a], [b]) => a.localeCompare(b, 'pl', { numeric: true }))
      .map(([year, assignments]) => ({ year, assignments }));
  });

  ngOnInit() {
    this.teacherClassesApi.getClasses().subscribe({
      next: (data) => this.teacherClasses.set({ status: 'ready', classes: data }),
      error: (error) => {
        console.error('Nie udało się pobrać klas:', error);
        this.teacherClasses.set({ status: 'error' });
      },
    });
  }
}
