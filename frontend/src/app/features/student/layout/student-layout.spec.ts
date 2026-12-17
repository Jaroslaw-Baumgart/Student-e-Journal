import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';
import { Auth } from '../../../core/auth';
import { StudentLayout } from './student-layout';

describe('StudentLayout', () => {
  const user = { id: 1, name: 'Jan', surname: 'Kowalski', role: 'student', class_id: 1 };
  let auth: { getCurrentUser: ReturnType<typeof vi.fn>; logout: ReturnType<typeof vi.fn> };
  let router: Router;

  beforeEach(() => {
    auth = { getCurrentUser: vi.fn().mockReturnValue(of(user)), logout: vi.fn().mockReturnValue(of(undefined)) };
    TestBed.configureTestingModule({ imports: [StudentLayout], providers: [
      provideRouter([]), { provide: Auth, useValue: auth },
    ] });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
  });

  it('wyświetla dane zalogowanego użytkownika', () => {
    const fixture = TestBed.createComponent(StudentLayout);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Jan Kowalski');
  });

  it('udostępnia logo jako link do strony startowej', () => {
    const fixture = TestBed.createComponent(StudentLayout);
    fixture.detectChanges();
    const logo = (fixture.nativeElement as HTMLElement).querySelector('a.brand');
    expect(logo?.getAttribute('href')).toBe('/student');
  });

  it('pokazuje ładowanie do czasu otrzymania danych', () => {
    const response = new Subject<typeof user>();
    auth.getCurrentUser.mockReturnValue(response.asObservable());
    const fixture = TestBed.createComponent(StudentLayout);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('[role="status"]')?.textContent).toContain('Ładowanie danych');
    expect(element.textContent).not.toContain('Nie udało się pobrać danych użytkownika');

    response.next(user);
    response.complete();
    fixture.detectChanges();

    expect(element.querySelector('[role="status"]')).toBeNull();
    expect(element.textContent).toContain('Jan Kowalski');
  });

  it('pokazuje błąd serwera zamiast ładowania i nie przekierowuje', () => {
    auth.getCurrentUser.mockReturnValue(throwError(() => ({ status: 500 })));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const fixture = TestBed.createComponent(StudentLayout);
      fixture.detectChanges();
      const element = fixture.nativeElement as HTMLElement;
      expect(element.textContent).toContain('Nie udało się pobrać danych użytkownika');
      expect(element.querySelector('[role="status"]')).toBeNull();
      expect(router.navigate).not.toHaveBeenCalled();
    } finally {
      log.mockRestore();
    }
  });

  it('przekierowuje na logowanie przy braku sesji', () => {
    auth.getCurrentUser.mockReturnValue(throwError(() => ({ status: 401 })));
    const fixture = TestBed.createComponent(StudentLayout);
    fixture.detectChanges();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('przekierowuje nauczyciela do jego panelu', () => {
    auth.getCurrentUser.mockReturnValue(of({ ...user, role: 'teacher', class_id: null }));
    const fixture = TestBed.createComponent(StudentLayout);
    fixture.detectChanges();
    expect(router.navigate).toHaveBeenCalledWith(['/teacher']);
    expect((fixture.nativeElement as HTMLElement).querySelector('.app-layout')).toBeNull();
  });

  it('wylogowuje użytkownika i przechodzi do logowania', () => {
    const fixture = TestBed.createComponent(StudentLayout);
    fixture.detectChanges();
    (fixture.nativeElement as HTMLElement).querySelector('button')!.click();
    expect(auth.logout).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });
});
