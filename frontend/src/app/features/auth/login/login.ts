import { Component, inject, signal, type OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Auth } from '../../../core/auth';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-login',
  styleUrl: './login.scss',
  templateUrl: './login.html',
})
export class Login implements OnInit {
  protected readonly loginError = signal<string | null>(null);

  private loadCurrentUser() {
    this.auth.getCurrentUser().subscribe({
      next: (user) => {
        if (user.role === 'student') {
          this.router.navigate(['/student']);
        }

        if (user.role === 'teacher') {
          this.router.navigate(['/teacher']);
        }
      },
      error: () => {},
    });
  }
  ngOnInit() {
    this.loadCurrentUser();
  }

  protected readonly loginForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });

  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  onSubmit() {
    this.loginError.set(null);
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }
    const form = this.loginForm.getRawValue();

    const { email, password } = form;

    this.auth.login(email, password).subscribe({
      next: (response) => {
        console.log('Zalogowano:', response);
        this.loadCurrentUser();
      },
      error: (error) => {
        if (error.status === 401) {
          this.loginError.set('Nieprawidłowy e-mail lub hasło');
          console.error('Nieprawidłowy e-mail lub hasło');
        } else {
          this.loginError.set('Błąd logowania');
          console.error('Błąd logowania:', error);
        }
      },
    });
  }
}
