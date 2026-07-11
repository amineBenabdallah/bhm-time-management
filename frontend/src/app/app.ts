import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthUser } from './core/auth/auth.models';
import { AuthService } from './core/auth/auth.service';

@Component({
  selector: 'app-root',
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  protected readonly title = signal('BHM Time Management');
  protected readonly email = signal('amine.benabdallah017@gmail.com');
  protected readonly password = signal('');
  protected readonly error = signal('');
  protected readonly loading = signal(false);
  protected readonly user = signal<AuthUser | null>(null);

  constructor(private readonly authService: AuthService) {}

  ngOnInit() {
    if (!this.authService.getToken()) {
      return;
    }

    this.authService.me().subscribe({
      next: (user) => this.user.set(user),
      error: () => this.authService.clearToken(),
    });
  }

  login() {
    this.error.set('');
    this.loading.set(true);

    this.authService.login(this.email(), this.password()).subscribe({
      next: (response) => {
        this.user.set(response.user);
        this.password.set('');
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Email ou mot de passe incorrect.');
        this.loading.set(false);
      },
    });
  }

  logout() {
    this.authService.logout().subscribe({ error: () => undefined });
    this.user.set(null);
  }
}
