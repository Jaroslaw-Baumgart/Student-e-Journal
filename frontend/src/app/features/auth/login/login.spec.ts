import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { Auth } from '../../../core/auth';
import { Login } from './login';

describe('Login', () => {
  let auth: { getCurrentUser: ReturnType<typeof vi.fn>; login: ReturnType<typeof vi.fn> };
  let router: { navigate: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    auth = { getCurrentUser: vi.fn().mockReturnValue(throwError(() => ({ status: 401 }))), login: vi.fn() };
    router = { navigate: vi.fn() };
    TestBed.configureTestingModule({ imports: [Login], providers: [
      { provide: Auth, useValue: auth }, { provide: Router, useValue: router },
    ] });
  });

  function setup() {
    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const email = element.querySelector<HTMLInputElement>('#email')!;
    const password = element.querySelector<HTMLInputElement>('#password')!;
    const fill = (input: HTMLInputElement, value: string) => {
      input.value = value;
      input.dispatchEvent(new Event('input'));
    };
    const submit = () => {
      element.querySelector('form')!.dispatchEvent(new Event('submit'));
      fixture.detectChanges();
    };
    return { fixture, element, email, password, fill, submit };
  }

  it('oznacza puste pola i nie wysyła formularza', () => {
    const view = setup();
    view.submit();
    expect(auth.login).not.toHaveBeenCalled();
    expect(view.email.classList.contains('invalid')).toBe(true);
    expect(view.password.classList.contains('invalid')).toBe(true);
  });

  it('pokazuje komunikat po błędnych danych', () => {
    auth.login.mockReturnValue(throwError(() => ({ status: 401 })));
    const view = setup();
    view.fill(view.email, 'uczen@example.com');
    view.fill(view.password, 'bledne');
    view.submit();
    expect(view.element.querySelector('[role="alert"]')?.textContent).toContain('Nieprawidłowy e-mail lub hasło');
  });

  it('po zalogowaniu odczytuje sesję i przechodzi do dashboardu', () => {
    auth.login.mockReturnValue(of({ message: 'Dane poprawne' }));
    auth.getCurrentUser.mockReturnValueOnce(throwError(() => ({ status: 401 }))).mockReturnValueOnce(of({ id: 1, role: 'student' }));
    const view = setup();
    view.fill(view.email, 'uczen@example.com');
    view.fill(view.password, 'Demo123!');
    view.submit();
    expect(auth.login).toHaveBeenCalledWith('uczen@example.com', 'Demo123!');
    expect(router.navigate).toHaveBeenCalledWith(['/student']);
  });

  it('po zalogowaniu nauczyciela przechodzi do jego panelu', () => {
    auth.login.mockReturnValue(of({ message: 'Dane poprawne' }));
    auth.getCurrentUser.mockReturnValueOnce(throwError(() => ({ status: 401 }))).mockReturnValueOnce(of({ id: 2, role: 'teacher' }));
    const view = setup();
    view.fill(view.email, 'nauczyciel@example.com');
    view.fill(view.password, 'Demo123!');
    view.submit();
    expect(router.navigate).toHaveBeenCalledWith(['/teacher']);
  });

  it('kieruje zalogowanego nauczyciela z logowania do panelu', () => {
    auth.getCurrentUser.mockReturnValue(of({ id: 2, role: 'teacher' }));
    setup();
    expect(router.navigate).toHaveBeenCalledWith(['/teacher']);
  });
});
