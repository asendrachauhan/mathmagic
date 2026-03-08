import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgZone } from '@angular/core';
import * as THREE from 'three';

@Component({
  selector: 'app-threejs-bg',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './threejs-bg.component.html',
  styleUrl: './threejs-bg.component.css',
})
export class ThreejsBgComponent implements AfterViewInit, OnDestroy {
  @ViewChild('canvas', { static: true })
  private canvasRef!: ElementRef<HTMLCanvasElement>;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;

  private animationId: number | null = null;
  private lastFrameTime = 0;
  private readonly frameInterval = 1000 / 30; // 30 fps max
  private isVisible = true;

  private stars?: THREE.Points;
  private shapes: THREE.Mesh[] = [];

  private mouseX = 0;
  private mouseY = 0;

  constructor(
    private readonly host: ElementRef<HTMLElement>,
    private readonly ngZone: NgZone,
  ) {}

  ngAfterViewInit(): void {
    this.initThree();
    this.addEventListeners();

    this.ngZone.runOutsideAngular(() => {
      this.animationId = requestAnimationFrame(this.animate);
    });
  }

  ngOnDestroy(): void {
    this.removeEventListeners();

    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }

    if (this.renderer) {
      this.renderer.dispose();
    }
  }

  private initThree(): void {
    const canvas = this.canvasRef.nativeElement;
    const hostEl = this.host.nativeElement;
    const rect = hostEl.getBoundingClientRect();

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(rect.width, rect.height);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x050216, 0.015);

    this.camera = new THREE.PerspectiveCamera(
      45,
      rect.width / rect.height,
      1,
      1000,
    );
    this.camera.position.set(0, 0, 60);

    this.addLights();
    this.addStars();
    this.addShapes();
  }

  private addLights(): void {
    const ambient = new THREE.AmbientLight(0xffffff, 0.8);
    const purpleLight = new THREE.PointLight(0x7c3aed, 1.2, 200);
    purpleLight.position.set(-40, 20, 30);
    const goldLight = new THREE.PointLight(0xf59e0b, 1.1, 200);
    goldLight.position.set(40, -10, 40);

    this.scene.add(ambient, purpleLight, goldLight);
  }

  private addStars(): void {
    const starCount = 400;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(starCount * 3);

    for (let i = 0; i < starCount; i++) {
      const i3 = i * 3;
      positions[i3] = (Math.random() - 0.5) * 200;
      positions[i3 + 1] = (Math.random() - 0.5) * 120;
      positions[i3 + 2] = (Math.random() - 0.5) * 200;
    }

    geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(positions, 3),
    );

    const material = new THREE.PointsMaterial({
      color: 0xf59e0b, // gold
      size: 0.4,
      transparent: true,
      opacity: 0.85,
      sizeAttenuation: true,
    });

    this.stars = new THREE.Points(geometry, material);
    this.scene.add(this.stars);
  }

  private addShapes(): void {
    const purple = 0x7c3aed;
    const gold = 0xf59e0b;

    const materials = [
      new THREE.MeshStandardMaterial({
        color: purple,
        metalness: 0.6,
        roughness: 0.3,
      }),
      new THREE.MeshStandardMaterial({
        color: gold,
        metalness: 0.7,
        roughness: 0.25,
      }),
    ];

    const geometries: THREE.BufferGeometry[] = [
      new THREE.IcosahedronGeometry(3, 0),
      new THREE.TorusGeometry(4, 1.2, 16, 48),
      new THREE.OctahedronGeometry(2.8, 0),
      new THREE.DodecahedronGeometry(3.2, 0),
    ];

    for (let i = 0; i < 10; i++) {
      const geom =
        geometries[Math.floor(Math.random() * geometries.length)].clone();
      const mat = materials[Math.floor(Math.random() * materials.length)];
      const mesh = new THREE.Mesh(geom, mat);

      mesh.position.set(
        (Math.random() - 0.5) * 80,
        (Math.random() - 0.5) * 40,
        (Math.random() - 0.5) * 80,
      );
      mesh.rotation.set(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI,
      );

      const scale = 0.6 + Math.random() * 0.8;
      mesh.scale.setScalar(scale);

      (mesh.userData as any).rotationSpeed = {
        x: (Math.random() - 0.5) * 0.003,
        y: (Math.random() - 0.5) * 0.004,
      };

      this.scene.add(mesh);
      this.shapes.push(mesh);
    }
  }

  private animate = (time: number) => {
    if (!this.renderer || !this.scene || !this.camera) {
      return;
    }

    this.animationId = requestAnimationFrame(this.animate);

    if (!this.isVisible) {
      return;
    }

    if (time - this.lastFrameTime < this.frameInterval) {
      return;
    }
    this.lastFrameTime = time;

    const mouseInfluenceX = (this.mouseX - 0.5) * 0.4;
    const mouseInfluenceY = (this.mouseY - 0.5) * 0.3;

    this.camera.position.x += (mouseInfluenceX * 20 - this.camera.position.x) * 0.02;
    this.camera.position.y += (mouseInfluenceY * 10 - this.camera.position.y) * 0.02;
    this.camera.lookAt(0, 0, 0);

    if (this.stars) {
      this.stars.rotation.y += 0.0008;
    }

    this.shapes.forEach((mesh, index) => {
      const speed = (mesh.userData as any).rotationSpeed ?? { x: 0.002, y: 0.003 };
      mesh.rotation.x += speed.x;
      mesh.rotation.y += speed.y;

      mesh.position.y += Math.sin(time * 0.001 + index) * 0.005;
    });

    this.renderer.render(this.scene, this.camera);
  };

  private addEventListeners(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('mousemove', this.handleMouseMove);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
  }

  private removeEventListeners(): void {
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('mousemove', this.handleMouseMove);
    document.removeEventListener(
      'visibilitychange',
      this.handleVisibilityChange,
    );
  }

  private handleResize = (): void => {
    if (!this.renderer || !this.camera) {
      return;
    }

    const hostEl = this.host.nativeElement;
    const rect = hostEl.getBoundingClientRect();

    this.camera.aspect = rect.width / rect.height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(rect.width, rect.height);
  };

  private handleMouseMove = (event: MouseEvent): void => {
    const hostEl = this.host.nativeElement;
    const rect = hostEl.getBoundingClientRect();

    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;

    this.mouseX = Math.min(Math.max(x, 0), 1);
    this.mouseY = Math.min(Math.max(y, 0), 1);
  };

  private handleVisibilityChange = (): void => {
    this.isVisible = document.visibilityState === 'visible';
  };
}

