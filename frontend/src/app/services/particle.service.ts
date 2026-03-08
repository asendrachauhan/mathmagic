import { Injectable } from '@angular/core';

export interface Particle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
}

@Injectable({
  providedIn: 'root'
})
export class ParticleService {
  createParticleBurst(x: number, y: number, count: number = 20): Particle[] {
    const particles: Particle[] = [];
    const colors = ['#ffd700', '#ffb700', '#ffed4e', '#fff700', '#ff6b6b'];
    
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count;
      const velocity = 2 + Math.random() * 3;
      
      particles.push({
        id: `particle-${Date.now()}-${i}`,
        x,
        y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        size: 3 + Math.random() * 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1.0
      });
    }
    
    return particles;
  }
}
