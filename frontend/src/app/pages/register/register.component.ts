import { Component } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { LanguageSwitcherComponent } from '../../components/language-switcher/language-switcher.component';
import { SoundService } from '../../services/sound.service';

interface Star {
  left: number;
  top: number;
  delay: number;
  size: number;
}

interface MathSymbol {
  left: number;
  top: number;
  delay: number;
  symbol: string;
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, CommonModule, TranslatePipe, LanguageSwitcherComponent],
  templateUrl: './register.component.html',
  styleUrl: './register.component.css',
})
export class RegisterComponent {
  errorMessage = '';
  loading = false;
  form: FormGroup;
  stars: Star[] = [];
  mathSymbols: MathSymbol[] = [];

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router,
    private soundService: SoundService
  ) {
    this.form = this.fb.nonNullable.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      phone: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
    });
    this.generateStars();
    this.generateMathSymbols();
  }

  private generateStars(): void {
    this.stars = [];
    for (let i = 0; i < 20; i++) {
      this.stars.push({
        left: Math.random() * 100,
        top: Math.random() * 100,
        delay: Math.random() * 3,
        size: Math.random() * 3 + 1
      });
    }
  }

  private generateMathSymbols(): void {
    const symbols = ['+', '-', '×', '÷'];
    this.mathSymbols = [];
    for (let i = 0; i < 8; i++) {
      this.mathSymbols.push({
        left: Math.random() * 100,
        top: Math.random() * 100,
        delay: Math.random() * 5,
        symbol: symbols[Math.floor(Math.random() * symbols.length)]
      });
    }
  }

  goBack(): void {
    window.history.back();
  }





  onSubmit() {
    if (this.form.invalid) return;
    this.errorMessage = '';
    this.loading = true;
    const { name, email, password, phone } = this.form.getRawValue();
    this.auth.register(name, email, password, phone).subscribe({
      next: (res: { success?: boolean; message?: string }) => {
        this.loading = false;
        if (res?.success) {
          this.router.navigate(['/dashboard']);
        } else {
          this.errorMessage = res?.message || 'Registration failed.';
        }
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err?.message || 'Registration failed.';
      },
    });
  }
}
