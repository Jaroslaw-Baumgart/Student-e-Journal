import { Component, inject, signal, type OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Auth, type CurrentUser } from '../../../core/auth';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-login',
  styleUrl: './login.scss',
  templateUrl: './login.html',
})
export class Login implements OnInit {
  protected readonly currentUser = signal<CurrentUser | null>(null);
  private loadCurrentUser() {
    this.auth.getCurrentUser().subscribe({
      next: (user) => this.currentUser.set(user),
      error: () => this.currentUser.set(null),
    });
  }
  ngOnInit() {
    this.loadCurrentUser();
  }

  logout() {
    this.auth.logout().subscribe({
      next: () => this.currentUser.set(null),
      error: (error) => console.error('Błąd wylogowania:', error),
    });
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
  onSubmit() {
    if (this.loginForm.invalid) {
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
        console.error('Błąd logowania:', error);
      },
    });
  }
}
