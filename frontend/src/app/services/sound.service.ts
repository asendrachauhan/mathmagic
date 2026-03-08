import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class SoundService {
  private audioContext: AudioContext | null = null;
  private masterGainNode: GainNode | null = null;
  private backgroundGainNode: GainNode | null = null;
  private sfxGainNode: GainNode | null = null;
  private convolverNode: ConvolverNode | null = null;

  private backgroundMusicOscillators: OscillatorNode[] = [];
  private backgroundAmbienceOscillators: OscillatorNode[] = [];
  private currentBackgroundMusic: { oscillators: OscillatorNode[], gainNodes: GainNode[] } | null = null;
  private currentAmbience: { oscillators: OscillatorNode[], gainNodes: GainNode[] } | null = null;

  private masterVolume = 0.7;
  private backgroundVolume = 0.3;
  private sfxVolume = 1.0;
  private isMuted = false;
  private isInitialized = false;

  constructor() {
    this.loadSoundSettings();
    this.initializeOnUserInteraction();
  }

  // Public method to manually initialize sound system
  initializeSound(): void {
    if (!this.isInitialized) {
      this.getAudioContext();
      this.isInitialized = true;
    }
  }

  private initializeOnUserInteraction(): void {
    const initAudio = () => {
      if (!this.isInitialized) {
        this.getAudioContext(); // This will trigger initialization
        this.isInitialized = true;
      }
    };

    // Initialize on first user interaction
    const events = ['click', 'touchstart', 'keydown'];
    events.forEach(event => {
      document.addEventListener(event, initAudio, { once: true });
    });
  }

  private getAudioContext(): AudioContext {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.setupAudioNodes();
    }

    // Resume if suspended (browser autoplay policy)
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }

    return this.audioContext;
  }

  private setupAudioNodes(): void {
    const ctx = this.getAudioContext();

    // Master gain node
    this.masterGainNode = ctx.createGain();
    this.masterGainNode.gain.value = this.masterVolume;

    // Background music gain node
    this.backgroundGainNode = ctx.createGain();
    this.backgroundGainNode.gain.value = this.backgroundVolume;

    // SFX gain node
    this.sfxGainNode = ctx.createGain();
    this.sfxGainNode.gain.value = this.sfxVolume;

    // Convolver node for reverb effects
    this.convolverNode = ctx.createConvolver();
    this.createReverbImpulse();

    // Connect nodes
    this.backgroundGainNode.connect(this.masterGainNode);
    this.sfxGainNode.connect(this.masterGainNode);
    this.sfxGainNode.connect(this.convolverNode);
    this.convolverNode.connect(this.masterGainNode);

    this.masterGainNode.connect(ctx.destination);

    this.isInitialized = true;
  }

  private createReverbImpulse(): void {
    const ctx = this.getAudioContext();
    const length = ctx.sampleRate * 2; // 2 seconds of reverb
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);

    for (let channel = 0; channel < 2; channel++) {
      const channelData = impulse.getChannelData(channel);
      for (let i = 0; i < length; i++) {
        channelData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2);
      }
    }

    this.convolverNode!.buffer = impulse;
  }

  private loadSoundSettings(): void {
    const saved = localStorage.getItem('mathmagic_sound_settings');
    if (saved) {
      const settings = JSON.parse(saved);
      this.masterVolume = settings.masterVolume ?? 0.7;
      this.backgroundVolume = settings.backgroundVolume ?? 0.3;
      this.sfxVolume = settings.sfxVolume ?? 1.0;
      this.isMuted = settings.isMuted ?? false;
    }
  }

  private saveSoundSettings(): void {
    localStorage.setItem('mathmagic_sound_settings', JSON.stringify({
      masterVolume: this.masterVolume,
      backgroundVolume: this.backgroundVolume,
      sfxVolume: this.sfxVolume,
      isMuted: this.isMuted
    }));
  }

  // BACKGROUND MUSIC
  playBackgroundMusic(): void {
    if (this.isMuted || !this.isInitialized) return;

    this.stopBackgroundMusic();

    const ctx = this.getAudioContext();
    const oscillators: OscillatorNode[] = [];
    const gainNodes: GainNode[] = [];

    // Pentatonic scale frequencies
    const pentatonicScale = [261.63, 293.66, 329.63, 392.00, 440.00]; // C4, D4, E4, G4, A4

    // Create magical melody loop
    const melody = [
      { freq: pentatonicScale[0], duration: 0.5, volume: 0.05 },
      { freq: pentatonicScale[2], duration: 0.5, volume: 0.05 },
      { freq: pentatonicScale[4], duration: 0.5, volume: 0.05 },
      { freq: pentatonicScale[3], duration: 0.5, volume: 0.05 },
      { freq: pentatonicScale[1], duration: 0.5, volume: 0.05 },
      { freq: pentatonicScale[0], duration: 1.0, volume: 0.05 },
      { freq: pentatonicScale[4], duration: 0.5, volume: 0.05 },
      { freq: pentatonicScale[2], duration: 1.5, volume: 0.05 }
    ];

    let startTime = ctx.currentTime;

    melody.forEach((note, index) => {
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.frequency.value = note.freq;
      oscillator.type = 'sine';

      gainNode.gain.setValueAtTime(0, startTime);
      gainNode.gain.linearRampToValueAtTime(note.volume, startTime + 0.1);
      gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + note.duration);

      oscillator.connect(gainNode);
      gainNode.connect(this.backgroundGainNode!);
      gainNode.connect(this.convolverNode!);

      oscillator.start(startTime);
      oscillator.stop(startTime + note.duration);

      oscillators.push(oscillator);
      gainNodes.push(gainNode);

      startTime += note.duration;
    });

    this.currentBackgroundMusic = { oscillators, gainNodes };

    // Loop the melody every 8 seconds
    setTimeout(() => {
      if (!this.isMuted) {
        this.playBackgroundMusic();
      }
    }, 8000);
  }

  stopBackgroundMusic(): void {
    if (this.currentBackgroundMusic) {
      this.currentBackgroundMusic.oscillators.forEach(osc => {
        try {
          osc.stop();
        } catch (e) {
          // Oscillator might already be stopped
        }
      });
      this.currentBackgroundMusic = null;
    }
  }

  // BACKGROUND AMBIENCE
  playBackgroundAmbience(): void {
    if (this.isMuted || !this.isInitialized) return;

    this.stopBackgroundAmbience();

    const ctx = this.getAudioContext();
    const oscillators: OscillatorNode[] = [];
    const gainNodes: GainNode[] = [];

    // Create low hum
    const humOscillator = ctx.createOscillator();
    const humGainNode = ctx.createGain();

    humOscillator.frequency.value = 80; // Low frequency hum
    humOscillator.type = 'sine';
    humGainNode.gain.value = 0.02; // Very low volume

    humOscillator.connect(humGainNode);
    humGainNode.connect(this.backgroundGainNode!);

    humOscillator.start();

    oscillators.push(humOscillator);
    gainNodes.push(humGainNode);

    // Create occasional sparkles
    const sparkleInterval = setInterval(() => {
      if (this.isMuted) {
        clearInterval(sparkleInterval);
        return;
      }

      const sparkleOscillator = ctx.createOscillator();
      const sparkleGainNode = ctx.createGain();

      sparkleOscillator.frequency.value = 800 + Math.random() * 400;
      sparkleOscillator.type = 'sine';

      sparkleGainNode.gain.setValueAtTime(0, ctx.currentTime);
      sparkleGainNode.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.1);
      sparkleGainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);

      sparkleOscillator.connect(sparkleGainNode);
      sparkleGainNode.connect(this.backgroundGainNode!);

      sparkleOscillator.start();
      sparkleOscillator.stop(ctx.currentTime + 0.5);

      oscillators.push(sparkleOscillator);
      gainNodes.push(sparkleGainNode);
    }, 2000 + Math.random() * 3000);

    this.currentAmbience = { oscillators, gainNodes };
  }

  stopBackgroundAmbience(): void {
    if (this.currentAmbience) {
      this.currentAmbience.oscillators.forEach(osc => {
        try {
          osc.stop();
        } catch (e) {
          // Oscillator might already be stopped
        }
      });
      this.currentAmbience = null;
    }
  }

  // SOUND EFFECTS
  playCorrect(): void {
  if (this.isMuted) return;

  // Initialize if not already done
  if (!this.isInitialized) {
    this.initializeSound();
  }

    const ctx = this.getAudioContext();
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6

    notes.forEach((freq, i) => {
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.frequency.value = freq;
      oscillator.type = 'sine';

      const startTime = ctx.currentTime + i * 0.1;
      gainNode.gain.setValueAtTime(0, startTime);
      gainNode.gain.linearRampToValueAtTime(0.2, startTime + 0.05);
      gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + 0.6);

      oscillator.connect(gainNode);
      gainNode.connect(this.sfxGainNode!);
      gainNode.connect(this.convolverNode!);

      oscillator.start(startTime);
      oscillator.stop(startTime + 0.6);
    });
  }

  playWrong(): void {
  if (this.isMuted) return;

  // Initialize if not already done
  if (!this.isInitialized) {
    this.initializeSound();
  }

    const ctx = this.getAudioContext();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.frequency.value = 150; // Low tone
    oscillator.type = 'triangle';

    gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);

    oscillator.connect(gainNode);
    gainNode.connect(this.sfxGainNode!);

    oscillator.start();
    oscillator.stop(ctx.currentTime + 0.3);
  }

  playLevelUp(): void {
  if (this.isMuted) return;

  // Initialize if not already done
  if (!this.isInitialized) {
    this.initializeSound();
  }

    const ctx = this.getAudioContext();
    const melody = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99]; // Ascending fanfare

    melody.forEach((freq, i) => {
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.frequency.value = freq;
      oscillator.type = 'sine';

      const startTime = ctx.currentTime + i * 0.15;
      gainNode.gain.setValueAtTime(0, startTime);
      gainNode.gain.linearRampToValueAtTime(0.3, startTime + 0.05);
      gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + 0.4);

      oscillator.connect(gainNode);
      gainNode.connect(this.sfxGainNode!);
      gainNode.connect(this.convolverNode!);

      oscillator.start(startTime);
      oscillator.stop(startTime + 0.4);
    });
  }

  playClick(): void {
    if (this.isMuted) return;

    // Initialize if not already done
    if (!this.isInitialized) {
      this.initializeSound();
    }

    const ctx = this.getAudioContext();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.frequency.value = 600;
    oscillator.type = 'sine';

    gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);

    oscillator.connect(gainNode);
    gainNode.connect(this.sfxGainNode!);

    oscillator.start();
    oscillator.stop(ctx.currentTime + 0.05);
  }

  playCelebration(): void {
    if (this.isMuted || !this.isInitialized) return;

    const ctx = this.getAudioContext();
    const melody = [
      523.25, 659.25, 783.99, 1046.50, // Ascending
      783.99, 1046.50, 1318.51, 1046.50 // Joyful flourish
    ];

    melody.forEach((freq, i) => {
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.frequency.value = freq;
      oscillator.type = 'sine';

      const startTime = ctx.currentTime + i * 0.2;
      const duration = i < 4 ? 0.3 : 0.4;

      gainNode.gain.setValueAtTime(0, startTime);
      gainNode.gain.linearRampToValueAtTime(0.25, startTime + 0.05);
      gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      oscillator.connect(gainNode);
      gainNode.connect(this.sfxGainNode!);
      gainNode.connect(this.convolverNode!);

      oscillator.start(startTime);
      oscillator.stop(startTime + duration);
    });
  }

  playStreakBonus(): void {
    if (this.isMuted || !this.isInitialized) return;

    const ctx = this.getAudioContext();

    // Three ascending sparkles
    for (let i = 0; i < 3; i++) {
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.frequency.value = 800 + (i * 200);
      oscillator.type = 'sine';

      const startTime = ctx.currentTime + i * 0.15;
      gainNode.gain.setValueAtTime(0, startTime);
      gainNode.gain.linearRampToValueAtTime(0.15, startTime + 0.05);
      gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + 0.3);

      oscillator.connect(gainNode);
      gainNode.connect(this.sfxGainNode!);
      gainNode.connect(this.convolverNode!);

      oscillator.start(startTime);
      oscillator.stop(startTime + 0.3);
    }
  }

  playBadgeEarned(): void {
    if (this.isMuted || !this.isInitialized) return;

    const ctx = this.getAudioContext();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    // Special unlock sound - sweeping frequency
    oscillator.frequency.setValueAtTime(400, ctx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.4);
    oscillator.type = 'sine';

    gainNode.gain.setValueAtTime(0, ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.1);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);

    oscillator.connect(gainNode);
    gainNode.connect(this.sfxGainNode!);
    gainNode.connect(this.convolverNode!);

    oscillator.start();
    oscillator.stop(ctx.currentTime + 0.6);
  }

  playPageTransition(): void {
    if (this.isMuted || !this.isInitialized) return;

    const ctx = this.getAudioContext();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    // Soft whoosh sound using noise and filter
    oscillator.frequency.value = 200;
    oscillator.type = 'sawtooth';

    gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);

    oscillator.connect(gainNode);
    gainNode.connect(this.sfxGainNode!);

    oscillator.start();
    oscillator.stop(ctx.currentTime + 0.2);
  }

  playSessionComplete(): void {
  if (this.isMuted) return;

  // Initialize if not already done
  if (!this.isInitialized) {
    this.initializeSound();
  }

    const ctx = this.getAudioContext();
    const melody = [
      523.25, 659.25, 783.99, 1046.50, // C5, E5, G5, C6 - ascending
      1046.50, 783.99, 659.25, 523.25, // C6, G5, E5, C5 - descending
      523.25, 659.25, 783.99, 1046.50, 1318.51 // Final flourish
    ];

    melody.forEach((freq, i) => {
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.frequency.value = freq;
      oscillator.type = 'sine';

      const startTime = ctx.currentTime + i * 0.15;
      const duration = i < 8 ? 0.3 : 0.5;

      gainNode.gain.setValueAtTime(0, startTime);
      gainNode.gain.linearRampToValueAtTime(0.3, startTime + 0.05);
      gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      oscillator.connect(gainNode);
      gainNode.connect(this.sfxGainNode!);
      gainNode.connect(this.convolverNode!);

      oscillator.start(startTime);
      oscillator.stop(startTime + duration);
    });
  }

  // CONTROLS
  setMasterVolume(volume: number): void {
    this.masterVolume = Math.max(0, Math.min(1, volume));
    if (this.masterGainNode) {
      this.masterGainNode.gain.value = this.isMuted ? 0 : this.masterVolume;
    }
    this.saveSoundSettings();
  }

  setBackgroundVolume(volume: number): void {
    this.backgroundVolume = Math.max(0, Math.min(1, volume));
    if (this.backgroundGainNode) {
      this.backgroundGainNode.gain.value = this.isMuted ? 0 : this.backgroundVolume;
    }
    this.saveSoundSettings();
  }

  setSfxVolume(volume: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, volume));
    if (this.sfxGainNode) {
      this.sfxGainNode.gain.value = this.isMuted ? 0 : this.sfxVolume;
    }
    this.saveSoundSettings();
  }

  toggleMute(): boolean {
    this.isMuted = !this.isMuted;

    if (this.masterGainNode) {
      this.masterGainNode.gain.value = this.isMuted ? 0 : this.masterVolume;
    }

    if (this.isMuted) {
      this.stopBackgroundMusic();
      this.stopBackgroundAmbience();
    }

    this.saveSoundSettings();
    return this.isMuted;
  }

  toggleSound(): boolean {
    return this.toggleMute();
  }

  isSoundEnabled(): boolean {
    return !this.isMuted;
  }

  // AUTO-START METHODS
  startBackgroundSounds(): void {
    // Start after user interaction
    setTimeout(() => {
      this.playBackgroundAmbience();
      this.playBackgroundMusic();
    }, 1000);
  }

  stopAllSounds(): void {
    this.stopBackgroundMusic();
    this.stopBackgroundAmbience();
  }

  // GETTERS
  getMasterVolume(): number {
    return this.masterVolume;
  }

  getBackgroundVolume(): number {
    return this.backgroundVolume;
  }

  getSfxVolume(): number {
    return this.sfxVolume;
  }

  getIsMuted(): boolean {
    return this.isMuted;
  }
}
