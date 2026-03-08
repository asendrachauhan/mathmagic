import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { LanguageService } from '../../services/language.service';
import { SoundService } from '../../services/sound.service';
import { VoiceService } from '../../services/voice.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

interface Language {
  code: string;
  name: string;
  nativeName: string;
  flag: string;
}

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css'
})
export class NavbarComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  isLoggedIn = false;
  currentLang = 'english';
  soundEnabled = true;
  voiceEnabled = true;
  showLanguageDropdown = false;
  showProfileDropdown = false;

  languages: Language[] = [
    { code: 'english', name: 'English', nativeName: 'English', flag: '🇬🇧' },
    { code: 'spanish', name: 'Spanish', nativeName: 'Español', flag: '🇪🇸' },
    { code: 'french', name: 'French', nativeName: 'Français', flag: '🇫🇷' },
    { code: 'german', name: 'German', nativeName: 'Deutsch', flag: '🇩🇪' },
    { code: 'italian', name: 'Italian', nativeName: 'Italiano', flag: '🇮🇹' },
    { code: 'portuguese', name: 'Portuguese', nativeName: 'Português', flag: '🇵🇹' },
    { code: 'russian', name: 'Russian', nativeName: 'Русский', flag: '🇷🇺' },
    { code: 'chinese', name: 'Chinese', nativeName: '中文', flag: '🇨🇳' },
    { code: 'japanese', name: 'Japanese', nativeName: '日本語', flag: '🇯🇵' },
    { code: 'hindi', name: 'Hindi', nativeName: 'हिन्दी', flag: '🇮🇳' }
  ];

  constructor(
    private router: Router,
    public authService: AuthService,
    private languageService: LanguageService,
    public soundService: SoundService,
    private voiceService: VoiceService
  ) {}

  ngOnInit(): void {
    this.checkAuthStatus();
    this.languageService.currentLang$.pipe(takeUntil(this.destroy$)).subscribe((lang: string) => {
      this.currentLang = lang;
    });

    // Update sound enabled state periodically
    this.updateSoundState();
    this.updateVoiceState();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private updateSoundState(): void {
    this.soundEnabled = this.soundService.isSoundEnabled();
  }

  private updateVoiceState(): void {
    this.voiceEnabled = this.voiceService.isVoiceEnabledForUser();
  }

  private checkAuthStatus(): void {
    const token = localStorage.getItem('token');
    this.isLoggedIn = !!token;
  }

  selectLanguage(lang: string): void {
    this.soundService.playClick();
    this.languageService.setLanguage(lang);
    this.showLanguageDropdown = false;
    this.updateSoundState(); // Update sound state after language change
  }

  toggleSound(): void {
    this.soundService.playClick();
    this.soundService.toggleSound();
    this.updateSoundState();
  }

  toggleVoice(): void {
    this.soundService.playClick();
    this.voiceService.toggleVoice();
    this.voiceEnabled = this.voiceService.isVoiceEnabledForUser();
  }

  upgrade(): void {
    this.soundService.playClick();
    this.router.navigate(['/subscription']);
  }

  toggleLanguageDropdown(): void {
    this.soundService.playClick();
    this.showLanguageDropdown = !this.showLanguageDropdown;
    this.showProfileDropdown = false;
  }

  toggleProfileDropdown(): void {
    this.soundService.playClick();
    this.showProfileDropdown = !this.showProfileDropdown;
    this.showLanguageDropdown = false;
  }

  logout(): void {
    this.soundService.playClick();
    this.authService.logout();
  }

  goToProfile(): void {
    this.soundService.playClick();
    // Navigate to profile page if exists
    this.showProfileDropdown = false;
  }

  goToSubscription(): void {
    this.soundService.playClick();
    this.router.navigate(['/subscription']);
    this.showProfileDropdown = false;
  }

  getCurrentLanguage(): Language {
    return this.languages.find(lang => lang.code === this.currentLang) || this.languages[0];
  }

  onVolumeChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    const volume = Number(target.value) / 100;
    this.soundService.setMasterVolume(volume);
  }

  toggleMute(): void {
    this.soundService.playClick();
    this.soundService.toggleMute();
    this.soundEnabled = this.soundService.isSoundEnabled();
  }

  closeDropdowns(): void {
    this.showLanguageDropdown = false;
    this.showProfileDropdown = false;
  }
}
