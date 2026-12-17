import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { Auth, type CurrentUser } from '../../../core/auth';
import { TeacherLayout } from './teacher-layout';

describe('TeacherLayout', () => {
  const teacher: CurrentUser = { id: 2, name: 'Anna', surname: 'Nowak', role: 'teacher', class_id: null };
  let auth: { getCurrentUser: ReturnType<typeof vi.fn>; logout: ReturnType<typeof vi.fn> };
  let router: Router;

  beforeEach(() => {
    auth = { getCurrentUser: vi.fn().mockReturnValue(of(teacher)), logout: vi.fn().mockReturnValue(of(undefined)) };
    TestBed.configureTestingModule({ imports: [TeacherLayout], providers: [provideRouter([]), { provide: Auth, useValue: auth }] });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
  });

  it('pokazuje ładowanie przed otrzymaniem danych nauczyciela', () => {
    const response = new Subject<CurrentUser>();
    auth.getCurrentUser.mockReturnValue(response.asObservable());
    const fixture = TestBed.createComponent(TeacherLayout);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('[role="status"]')?.textContent).toContain('Ładowanie danych');
    expect(element.querySelector('.app-layout')).toBeNull();
    response.next(teacher);
    fixture.detectChanges();
    expect(element.textContent).toContain('Anna Nowak');
    expect(element.querySelector('.app-layout')).not.toBeNull();
  });

  it('przekierowuje ucznia bez pokazywania panelu nauczyciela', () => {
    auth.getCurrentUser.mockReturnValue(of({ ...teacher, role: 'student', class_id: 1 }));
    const fixture = TestBed.createComponent(TeacherLayout);
    fixture.detectChanges();
    expect(router.navigate).toHaveBeenCalledWith(['/student']);
    expect((fixture.nativeElement as HTMLElement).querySelector('.app-layout')).toBeNull();
  });

  it('przekierowuje niezalogowaną osobę', () => {
    auth.getCurrentUser.mockReturnValue(throwError(() => ({ status: 401 })));
    const fixture = TestBed.createComponent(TeacherLayout);
    fixture.detectChanges();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
    expect((fixture.nativeElement as HTMLElement).querySelector('.app-layout')).toBeNull();
  });

  it('pokazuje błąd serwera', () => {
    auth.getCurrentUser.mockReturnValue(throwError(() => ({ status: 500 })));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const fixture = TestBed.createComponent(TeacherLayout);
      fixture.detectChanges();
      expect((fixture.nativeElement as HTMLElement).textContent).toContain('Nie udało się pobrać danych użytkownika');
      expect(router.navigate).not.toHaveBeenCalled();
    } finally { log.mockRestore(); }
  });

  it('wylogowuje nauczyciela', () => {
    const fixture = TestBed.createComponent(TeacherLayout);
    fixture.detectChanges();
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.logout-button')!.click();
    expect(auth.logout).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });
});
