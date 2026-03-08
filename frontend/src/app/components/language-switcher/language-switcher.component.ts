import { Component, computed, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LanguageService, LanguageOption, LanguageCode } from '../../services/language.service';
import { SoundService } from '../../services/sound.service';

@Component({
  selector: 'app-language-switcher',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './language-switcher.component.html',
  styleUrl: './language-switcher.component.css',
})
export class LanguageSwitcherComponent {
  readonly isOpen = signal(false);
  readonly languages = signal<LanguageOption[]>([]);
  readonly currentLanguageCode = signal<LanguageCode>('english');

  readonly currentLanguage = computed(() => {
    const list = this.languages();
    const code = this.currentLanguageCode();
    return list.find((l) => l.code === code) ?? list[0] ?? { code: 'english' as LanguageCode, name: 'English', nativeName: 'English', flag: '🇬🇧' };
  });

  constructor(
    private readonly languageService: LanguageService,
    private readonly soundService: SoundService
  ) {
    this.languages.set(this.languageService.getLanguageOptions());
    this.currentLanguageCode.set(this.languageService.getCurrentLang() as LanguageCode);
  }

  toggleDropdown(): void {
    this.isOpen.update((open) => !open);
  }

  closeDropdown(): void {
    this.isOpen.set(false);
  }

  selectLanguage(code: LanguageCode): void {
    this.languageService.setLanguage(code);
    this.currentLanguageCode.set(code);
    this.closeDropdown();
    this.soundService.playClick();
  }

  toggleSound(): void {
    this.soundService.toggleSound();
  }

  isSoundEnabled(): boolean {
    return this.soundService.isSoundEnabled();
  }

  getFlag(code: LanguageCode): string {
    const lang = this.languages().find((l) => l.code === code);
    return lang?.flag || '🌍';
  }
}
