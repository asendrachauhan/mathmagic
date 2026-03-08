import { Component } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../services/api.service';
import { AVATAR_OPTIONS, GRADES } from '../../models/child.model';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { LanguageSwitcherComponent } from '../../components/language-switcher/language-switcher.component';
import { SoundService } from '../../services/sound.service';

@Component({
  selector: 'app-add-child',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule, TranslatePipe],
  templateUrl: './add-child.component.html',
  styleUrl: './add-child.component.css',
})
export class AddChildComponent {
  errorMessage = '';
  loading = false;
  avatarOptions = [...AVATAR_OPTIONS];
  grades = [...GRADES];
  form: FormGroup;

  constructor(
    private fb: FormBuilder,
    private api: ApiService,
    private router: Router,
    private soundService: SoundService
  ) {
    this.form = this.fb.nonNullable.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      age: ['', [Validators.required, Validators.min(3), Validators.max(15)]],
      grade: ['', Validators.required],
      languagePreference: ['English'],
      avatar: ['�'],
    });
  }

  goBack(): void {
    this.soundService.playClick();
    window.history.back();
  }

  onSubmit() {
    if (this.form.invalid) return;
    this.errorMessage = '';
    this.loading = true;
    const { name, age, grade, avatar } = this.form.getRawValue();
    this.api
      .post<{ child: { _id: string } }>('/child/create', { name, age, grade, avatar })
      .subscribe({
        next: (res) => {
          this.loading = false;
          if (res?.success) {
            this.router.navigate(['/dashboard']);
          } else {
            this.errorMessage =
              (res as { message?: string })?.message || 'Could not add child.';
          }
        },
        error: (err) => {
          this.loading = false;
          this.errorMessage = err?.message || 'Could not add child.';
        },
      });
  }
}
