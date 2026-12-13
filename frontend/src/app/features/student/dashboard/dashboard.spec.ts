import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { Auth } from '../../../core/auth';
import { Dashboard } from './dashboard';

describe('Dashboard', () => {
  const user = { id: 1, name: 'Jan', surname: 'Kowalski', role: 'student', class_id: 1 };
  let auth: { getCurrentUser: ReturnType<typeof vi.fn>; logout: ReturnType<typeof vi.fn> };
  let router: { navigate: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    auth = { getCurrentUser: vi.fn().mockReturnValue(of(user)), logout: vi.fn().mockReturnValue(of(undefined)) };
    router = { navigate: vi.fn() };
    TestBed.configureTestingModule({ imports: [Dashboard], providers: [
      { provide: Auth, useValue: auth }, { provide: Router, useValue: router },
    ] });
  });

  it('wyświetla dane zalogowanego użytkownika', () => {
    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Cześć, Jan!');
  });

  it('przekierowuje na logowanie przy braku sesji', () => {
    auth.getCurrentUser.mockReturnValue(throwError(() => ({ status: 401 })));
    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('wylogowuje użytkownika i przechodzi do logowania', () => {
    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();
    (fixture.nativeElement as HTMLElement).querySelector('button')!.click();
    expect(auth.logout).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });
});
