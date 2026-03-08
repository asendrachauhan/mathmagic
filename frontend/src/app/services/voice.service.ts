import { Injectable, OnDestroy } from '@angular/core';
import { LanguageService } from './language.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class VoiceService implements OnDestroy {
  private synthesis: SpeechSynthesis;
  private voices: SpeechSynthesisVoice[] = [];
  private currentLang = 'english';
  private isSpeaking = false;
  private isVoiceEnabled = true;
  private destroy$ = new Subject<void>();

  private isSpeakingSubject = new Subject<boolean>();
  isSpeaking$ = this.isSpeakingSubject.asObservable();

  // Language map for Web Speech API
  private readonly VOICE_LANG_MAP = {
    'english': 'en-IN',
    'hindi': 'hi-IN',
    'spanish': 'es-ES',
    'french': 'fr-FR',
    'german': 'de-DE',
    'italian': 'it-IT',
    'portuguese': 'pt-PT',
    'russian': 'ru-RU',
    'chinese': 'zh-CN',
    'japanese': 'ja-JP'
  };

  constructor(private languageService: LanguageService) {
    this.synthesis = window.speechSynthesis;
    this.loadVoices();
    this.loadVoiceSettings();
    this.subscribeToLanguageChanges();
    this.initializeOnUserInteraction();

    // Reload voices when they become available
    if (this.synthesis.onvoiceschanged !== undefined) {
      this.synthesis.onvoiceschanged = () => this.loadVoices();
    }
  }

  private initializeOnUserInteraction(): void {
    const initVoice = () => {
      // Initialize speech synthesis on first user interaction
      if (this.synthesis && this.synthesis.getVoices().length === 0) {
        this.loadVoices();
      }
    };

    // Initialize on first user interaction
    const events = ['click', 'touchstart', 'keydown'];
    events.forEach(event => {
      document.addEventListener(event, initVoice, { once: true });
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.stopSpeaking();
  }

  private loadVoices(): void {
    this.voices = this.synthesis.getVoices();
  }

  private loadVoiceSettings(): void {
    const saved = localStorage.getItem('mathmagic_voice_enabled');
    this.isVoiceEnabled = saved !== 'false';
  }

  private saveVoiceSettings(): void {
    localStorage.setItem('mathmagic_voice_enabled', this.isVoiceEnabled.toString());
  }

  private subscribeToLanguageChanges(): void {
    this.languageService.currentLang$
      .pipe(takeUntil(this.destroy$))
      .subscribe(lang => {
        this.currentLang = lang;
      });
  }

  private getBestVoiceForLanguage(language: string): SpeechSynthesisVoice | null {
    const langCode = this.VOICE_LANG_MAP[language as keyof typeof this.VOICE_LANG_MAP] || 'en-IN';

    // Try to find exact match
    let voice = this.voices.find(v => v.lang.startsWith(langCode));

    // If not found, try broader language match
    if (!voice && langCode.includes('-')) {
      const baseLang = langCode.split('-')[0];
      voice = this.voices.find(v => v.lang.startsWith(baseLang));
    }

    // Finally, fallback to English Indian
    if (!voice) {
      voice = this.voices.find(v => v.lang.startsWith('en-IN'));
    }

    return voice || null;
  }

  speakProblem(problem: any, language?: string): void {
    if (!this.isVoiceEnabled || !this.synthesis) return;

    // Check if speech synthesis is available
    if (!window.speechSynthesis) {
      console.warn('Speech synthesis not supported in this browser');
      return;
    }

    // Stop any current speech
    this.stopSpeaking();

    const targetLang = language || this.currentLang;
    const voice = this.getBestVoiceForLanguage(targetLang);

    if (!voice) {
      console.warn('No voice available for language:', targetLang);
      return;
    }

    // Create utterance for the story/problem
    const utterance = new SpeechSynthesisUtterance();
    utterance.voice = voice;
    utterance.rate = 0.8; // Slower for kids
    utterance.pitch = 1.2; // Friendly higher pitch
    utterance.volume = 0.8;

    // Combine story text and question
    let textToSpeak = '';

    if (problem.story) {
      textToSpeak = problem.story;
    } else if (problem.text) {
      textToSpeak = problem.text;
    } else if (problem.question) {
      textToSpeak = problem.question;
    }

    // Add question if available
    if (problem.question && !textToSpeak.includes(problem.question)) {
      textToSpeak += '. ' + problem.question;
    }

    utterance.text = textToSpeak;

    // Handle speaking events
    utterance.onstart = () => {
      this.isSpeaking = true;
      this.isSpeakingSubject.next(true);
    };

    utterance.onend = () => {
      this.isSpeaking = false;
      this.isSpeakingSubject.next(false);
    };

    utterance.onerror = (event) => {
      console.error('Speech synthesis error:', event);
      this.isSpeaking = false;
      this.isSpeakingSubject.next(false);
    };

    this.synthesis.speak(utterance);
  }

  speakMessage(message: string, language?: string): void {
    if (!this.isVoiceEnabled || !this.synthesis) return;

    // Check if speech synthesis is available
    if (!window.speechSynthesis) {
      console.warn('Speech synthesis not supported in this browser');
      return;
    }

    this.stopSpeaking();

    const targetLang = language || this.currentLang;
    const voice = this.getBestVoiceForLanguage(targetLang);

    if (!voice) return;

    const utterance = new SpeechSynthesisUtterance();
    utterance.voice = voice;
    utterance.rate = 0.8;
    utterance.pitch = 1.2;
    utterance.volume = 0.8;
    utterance.text = message;

    utterance.onstart = () => {
      this.isSpeaking = true;
      this.isSpeakingSubject.next(true);
    };

    utterance.onend = () => {
      this.isSpeaking = false;
      this.isSpeakingSubject.next(false);
    };

    utterance.onerror = () => {
      this.isSpeaking = false;
      this.isSpeakingSubject.next(false);
    };

    this.synthesis.speak(utterance);
  }

  speakResult(isCorrect: boolean, language?: string): void {
    if (!this.isVoiceEnabled || !this.synthesis) return;

    const targetLang = language || this.currentLang;
    const voice = this.getBestVoiceForLanguage(targetLang);

    if (!voice) return;

    const utterance = new SpeechSynthesisUtterance();
    utterance.voice = voice;
    utterance.rate = 0.8;
    utterance.pitch = 1.2;
    utterance.volume = 0.8;

    // Use language service to get correct message
    if (isCorrect) {
      utterance.text = this.languageService.getRandomCorrectMessage();
    } else {
      utterance.text = this.languageService.getRandomWrongMessage();
    }

    utterance.onstart = () => {
      this.isSpeaking = true;
      this.isSpeakingSubject.next(true);
    };

    utterance.onend = () => {
      this.isSpeaking = false;
      this.isSpeakingSubject.next(false);
    };

    utterance.onerror = () => {
      this.isSpeaking = false;
      this.isSpeakingSubject.next(false);
    };

    this.synthesis.speak(utterance);
  }

  stopSpeaking(): void {
    if (this.synthesis) {
      this.synthesis.cancel();
      this.isSpeaking = false;
      this.isSpeakingSubject.next(false);
    }
  }

  toggleVoice(): boolean {
    this.isVoiceEnabled = !this.isVoiceEnabled;
    this.saveVoiceSettings();

    if (!this.isVoiceEnabled) {
      this.stopSpeaking();
    }

    return this.isVoiceEnabled;
  }

  isCurrentlySpeaking(): boolean {
    return this.isSpeaking;
  }

  isVoiceEnabledForUser(): boolean {
    return this.isVoiceEnabled;
  }

  // Get available voices for debugging
  getAvailableVoices(): SpeechSynthesisVoice[] {
    return [...this.voices];
  }

  // Get current language code being used for speech
  getCurrentSpeechLanguage(): string {
    return this.VOICE_LANG_MAP[this.currentLang as keyof typeof this.VOICE_LANG_MAP] || 'en-IN';
  }

  // Test voice for current language
  testCurrentVoice(): void {
    if (!this.isVoiceEnabled) return;

    const voice = this.getBestVoiceForLanguage(this.currentLang);
    if (voice) {
      const utterance = new SpeechSynthesisUtterance(`Testing voice for ${this.currentLang}`);
      utterance.voice = voice;
      utterance.rate = 0.8;
      utterance.pitch = 1.2;
      this.synthesis.speak(utterance);
    }
  }
}
