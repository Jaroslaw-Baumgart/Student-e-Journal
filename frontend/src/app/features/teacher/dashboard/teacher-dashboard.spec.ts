import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TeacherDashboard } from './teacher-dashboard';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { TeacherLayout } from '../layout/teacher-layout';
import { TimetableApi } from '../timetable/timetable-api';
import { vi } from 'vitest';

describe('TeacherDashboard', () => {
  let component: TeacherDashboard;
  let fixture: ComponentFixture<TeacherDashboard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TeacherDashboard],
      providers: [
        provideRouter([]),
        { provide: TeacherLayout, useValue: { state: signal({ status: 'ready', user: { name: 'Anna' } }) } },
        { provide: TimetableApi, useValue: { getTimetable: () => of([]) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TeacherDashboard);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('pokazuje maksymalnie trzy różne dzisiejsze prowadzenia i link do wszystkich klas', () => {
    const day = vi.spyOn(Date.prototype, 'getDay').mockReturnValue(1);
    try {
      const lesson = (id: number, classId: number, subject: string, dayOfWeek = 1) => ({
        id, dayOfWeek, lessonNumber: id, subject, time: null,
        schoolClass: { id: classId, name: `${classId}A` },
      });
      vi.spyOn(TestBed.inject(TimetableApi), 'getTimetable').mockReturnValue(of([
        lesson(1, 1, 'Matematyka'), lesson(2, 1, 'Matematyka'),
        lesson(3, 1, 'Fizyka'), lesson(4, 2, 'Matematyka'),
        lesson(5, 3, 'Historia'), lesson(6, 4, 'Biologia', 2),
      ]));
      const currentFixture = TestBed.createComponent(TeacherDashboard);
      currentFixture.detectChanges();
      const card = (currentFixture.nativeElement as HTMLElement).querySelector('.classes-card')!;
      expect(card.querySelectorAll('.overview-row')).toHaveLength(3);
      expect(card.textContent).toContain('Fizyka');
      expect(card.textContent).not.toContain('Historia');
      expect(card.textContent).not.toContain('Biologia');
      expect(card.getAttribute('href')).toBe('/teacher/classes');
    } finally {
      day.mockRestore();
    }
  });
});
