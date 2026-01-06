import * as THREE from "three";
import { Field } from "./Field";
import { Frisbee } from "./Frisbee";
import { Obstacle } from "./Obstacle";
import { Player } from "./Player";

export class FrisbeeGame {
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private field: Field;
  private frisbee: Frisbee;
  private thrower: Player;
  private receiver: Player;
  private obstacles: Obstacle[] = [];

  private isLaunching = false;
  private isDragging = false;
  private dragStart = new THREE.Vector2();
  private dragCurrent = new THREE.Vector2();
  private launchPower = 0;
  private launchCurve = 0;

  private currentBase = 0;
  private baseDistance = 25; // Distance between bases (más separadas)
  private level = 1;
  private score = 0;

  // Cámara más inclinada desde arriba (más Y, menos Z)
  private cameraOffset = new THREE.Vector3(0, 14, 8);
  private cameraTarget = new THREE.Vector3();
  private followingFrisbee = false;

  // UI elements
  private trajectoryLine: THREE.Line | null = null;
  private powerIndicator: HTMLDivElement | null = null;
  private baseDisplay: HTMLDivElement | null = null;

  constructor(container: HTMLElement) {
    // Scene setup
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb); // Sky blue
    this.scene.fog = new THREE.Fog(0x87ceeb, 50, 150);

    // Camera setup - use window size initially, will be updated on resize
    this.camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );

    // Renderer setup
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    // Make canvas fill container
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";

    // Create game elements
    this.field = new Field(this.scene);
    this.frisbee = new Frisbee(this.scene);
    this.thrower = new Player(this.scene, 0x3498db, new THREE.Vector3(0, 0, 0));
    this.receiver = new Player(
      this.scene,
      0x2ecc71,
      new THREE.Vector3(0, 0, -this.baseDistance)
    );

    // Setup lighting
    this.setupLighting();

    // Setup UI
    this.setupUI(container);

    // Setup controls
    this.setupControls();

    // Initial camera position
    this.updateCameraPosition(true);

    // Spawn initial obstacles
    this.spawnObstacles();

    // Start game loop
    this.animate();
  }

  private setupLighting(): void {
    // Ambient light
    const ambient = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(ambient);

    // Directional light (sun)
    const sun = new THREE.DirectionalLight(0xffffff, 0.8);
    sun.position.set(10, 30, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 0.5;
    sun.shadow.camera.far = 100;
    sun.shadow.camera.left = -30;
    sun.shadow.camera.right = 30;
    sun.shadow.camera.top = 30;
    sun.shadow.camera.bottom = -30;
    this.scene.add(sun);
  }

  private setupUI(container: HTMLElement): void {
    // Power indicator
    this.powerIndicator = document.createElement("div");
    this.powerIndicator.style.cssText = `
      position: absolute;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%);
      width: 200px;
      height: 20px;
      background: rgba(0,0,0,0.3);
      border-radius: 10px;
      overflow: hidden;
      display: none;
    `;
    const powerBar = document.createElement("div");
    powerBar.id = "power-bar";
    powerBar.style.cssText = `
      width: 0%;
      height: 100%;
      background: linear-gradient(90deg, #2ecc71, #f1c40f, #e74c3c);
      transition: width 0.05s;
    `;
    this.powerIndicator.appendChild(powerBar);
    container.appendChild(this.powerIndicator);

    // Base display - número grande en el centro superior
    this.baseDisplay = document.createElement("div");
    this.baseDisplay.style.cssText = `
      position: absolute;
      top: 30px;
      left: 50%;
      transform: translateX(-50%);
      font-family: 'Arial Black', sans-serif;
      font-size: 72px;
      font-weight: 900;
      color: white;
      text-shadow: 3px 3px 6px rgba(0,0,0,0.5);
      letter-spacing: 2px;
    `;
    this.baseDisplay.textContent = "0";
    container.appendChild(this.baseDisplay);
  }

  private setupControls(): void {
    const canvas = this.renderer.domElement;

    canvas.addEventListener("mousedown", (e) => this.onDragStart(e));
    canvas.addEventListener("mousemove", (e) => this.onDragMove(e));
    canvas.addEventListener("mouseup", (e) => this.onDragEnd(e));
    canvas.addEventListener("mouseleave", () => this.cancelDrag());

    // Touch support
    canvas.addEventListener("touchstart", (e) => {
      e.preventDefault();
      const touch = e.touches[0];
      this.onDragStart(touch as any);
    });
    canvas.addEventListener("touchmove", (e) => {
      e.preventDefault();
      const touch = e.touches[0];
      this.onDragMove(touch as any);
    });
    canvas.addEventListener("touchend", (e) => {
      e.preventDefault();
      this.onDragEnd(e as any);
    });
  }

  private onDragStart(e: MouseEvent): void {
    if (this.isLaunching || this.followingFrisbee) return;

    this.isDragging = true;
    this.dragStart.set(e.clientX, e.clientY);
    this.dragCurrent.set(e.clientX, e.clientY);

    if (this.powerIndicator) {
      this.powerIndicator.style.display = "block";
    }

    this.createTrajectoryLine();
  }

  private onDragMove(e: MouseEvent): void {
    if (!this.isDragging) return;

    this.dragCurrent.set(e.clientX, e.clientY);

    // Calculate power based on vertical drag
    const dragY = this.dragStart.y - this.dragCurrent.y;
    this.launchPower = Math.min(Math.max(dragY / 150, 0), 1);

    // Calculate curve based on horizontal drag
    const dragX = this.dragCurrent.x - this.dragStart.x;
    this.launchCurve = Math.max(-1, Math.min(1, dragX / 100));

    // Update power bar
    const powerBar = document.getElementById("power-bar");
    if (powerBar) {
      powerBar.style.width = `${this.launchPower * 100}%`;
    }

    // Update trajectory preview
    this.updateTrajectoryLine();
  }

  private onDragEnd(e: MouseEvent): void {
    if (!this.isDragging) return;

    this.isDragging = false;

    if (this.powerIndicator) {
      this.powerIndicator.style.display = "none";
    }

    this.removeTrajectoryLine();

    if (this.launchPower > 0.1) {
      this.launchFrisbee();
    }
  }

  private cancelDrag(): void {
    this.isDragging = false;
    if (this.powerIndicator) {
      this.powerIndicator.style.display = "none";
    }
    this.removeTrajectoryLine();
  }

  private createTrajectoryLine(): void {
    const material = new THREE.LineDashedMaterial({
      color: 0xffffff,
      dashSize: 0.5,
      gapSize: 0.3,
      linewidth: 2,
    });

    const points = [new THREE.Vector3(), new THREE.Vector3()];
    const geometry = new THREE.BufferGeometry().setFromPoints(points);

    this.trajectoryLine = new THREE.Line(geometry, material);
    this.trajectoryLine.computeLineDistances();
    this.scene.add(this.trajectoryLine);
  }

  private updateTrajectoryLine(): void {
    if (!this.trajectoryLine) return;

    const throwerPos = this.thrower.getPosition();
    const receiverPos = this.receiver.getPosition();

    // Calculate trajectory with horizontal curve only (no vertical arc)
    const points: THREE.Vector3[] = [];
    const segments = 20;
    const flyHeight = 1.5; // Altura constante del frisbee

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      // Curva horizontal basada en el arrastre
      const curveOffset =
        this.launchCurve * Math.sin(t * Math.PI) * 5 * this.launchPower;
      const x = throwerPos.x + curveOffset;
      const y = flyHeight; // Altura fija, sin arco vertical
      const z =
        throwerPos.z + (receiverPos.z - throwerPos.z) * t * this.launchPower;
      points.push(new THREE.Vector3(x, y, z));
    }

    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    this.trajectoryLine.geometry.dispose();
    this.trajectoryLine.geometry = geometry;
    this.trajectoryLine.computeLineDistances();
  }

  private removeTrajectoryLine(): void {
    if (this.trajectoryLine) {
      this.scene.remove(this.trajectoryLine);
      this.trajectoryLine.geometry.dispose();
      this.trajectoryLine = null;
    }
  }

  private launchFrisbee(): void {
    this.isLaunching = true;
    this.followingFrisbee = true;

    const throwerPos = this.thrower.getPosition();
    const receiverPos = this.receiver.getPosition();

    // Set frisbee starting position
    this.frisbee.setPosition(throwerPos.x, throwerPos.y + 1.5, throwerPos.z);
    this.frisbee.show();

    // Throw animation on player
    this.thrower.throwAnimation();

    // Launch frisbee with curve
    this.frisbee.launch(receiverPos, this.launchPower, this.launchCurve, () =>
      this.onFrisbeeLanded()
    );
  }

  private onFrisbeeLanded(): void {
    // Check if hit an obstacle
    const frisbeePos = this.frisbee.getPosition();
    let hitObstacle = false;

    for (const obstacle of this.obstacles) {
      if (obstacle.checkCollision(frisbeePos)) {
        hitObstacle = true;
        break;
      }
    }

    if (hitObstacle) {
      this.onMiss();
    } else {
      this.onCatch();
    }
  }

  private onCatch(): void {
    this.currentBase++;
    this.updateBaseDisplay();

    // Receiver catches
    this.receiver.catchAnimation();

    // Avanzar a la siguiente base inmediatamente
    setTimeout(() => {
      this.advanceToNextBase();
    }, 300);
  }

  private onMiss(): void {
    // Flash red and reset
    this.frisbee.hide();

    // Visual feedback
    const originalBg = this.scene.background as THREE.Color;
    this.scene.background = new THREE.Color(0xff6b6b);

    setTimeout(() => {
      this.scene.background = originalBg;
      this.resetThrow();
    }, 300);
  }

  private advanceToNextBase(): void {
    // Level up every 5 bases
    if (this.currentBase % 5 === 0) {
      this.level++;
    }

    // Move players: el receptor ahora es el lanzador
    const oldThrower = this.thrower;
    this.thrower = this.receiver;

    // Crear nuevo receptor adelante
    const newReceiverPos = new THREE.Vector3(
      0,
      0,
      this.thrower.getPosition().z - this.baseDistance
    );

    oldThrower.remove();
    this.receiver = new Player(this.scene, 0x2ecc71, newReceiverPos);

    // Mover el campo hacia adelante
    this.field.moveForward(this.baseDistance);

    // Limpiar obstáculos y generar nuevos
    this.clearObstacles();
    this.spawnObstacles();

    // Reset frisbee - listo para nuevo lanzamiento
    this.frisbee.hide();
    this.frisbee.reset();

    // Reset estado de lanzamiento
    this.followingFrisbee = false;
    this.isLaunching = false;
    this.launchPower = 0;
    this.launchCurve = 0;

    // Actualizar cámara para el nuevo lanzador
    this.updateCameraPosition(false);
  }

  private resetThrow(): void {
    this.frisbee.hide();
    this.frisbee.reset();
    this.followingFrisbee = false;
    this.isLaunching = false;
  }

  private spawnObstacles(): void {
    const throwerZ = this.thrower.getPosition().z;
    const receiverZ = this.receiver.getPosition().z;
    const midZ = (throwerZ + receiverZ) / 2;

    // Number of obstacles based on level
    const numObstacles = Math.min(3 + this.level, 10);

    for (let i = 0; i < numObstacles; i++) {
      const x = (Math.random() - 0.5) * 8;
      const z = midZ + (Math.random() - 0.5) * (this.baseDistance * 0.6);
      const speed = 1 + Math.random() * this.level * 0.5;
      const direction = Math.random() > 0.5 ? 1 : -1;

      const obstacle = new Obstacle(
        this.scene,
        new THREE.Vector3(x, 0, z),
        speed,
        direction
      );
      this.obstacles.push(obstacle);
    }
  }

  private clearObstacles(): void {
    for (const obstacle of this.obstacles) {
      obstacle.remove();
    }
    this.obstacles = [];
  }

  private updateCameraPosition(immediate: boolean): void {
    const throwerPos = this.thrower.getPosition();

    this.cameraTarget.copy(throwerPos).add(this.cameraOffset);

    if (immediate) {
      this.camera.position.copy(this.cameraTarget);
      // Mirar más hacia adelante para vista inclinada
      this.camera.lookAt(throwerPos.x, throwerPos.y, throwerPos.z - 15);
    }
  }

  private updateBaseDisplay(): void {
    if (this.baseDisplay) {
      this.baseDisplay.textContent = `${this.currentBase}`;
    }
  }

  private animate = (): void => {
    requestAnimationFrame(this.animate);

    const delta = 1 / 60; // Fixed timestep

    // Update obstacles
    for (const obstacle of this.obstacles) {
      obstacle.update(delta);
    }

    // Update frisbee
    this.frisbee.update(delta);

    // Camera follow
    if (this.followingFrisbee && this.frisbee.isVisible()) {
      const frisbeePos = this.frisbee.getPosition();
      const targetCamPos = new THREE.Vector3(
        frisbeePos.x * 0.3,
        frisbeePos.y + 10,
        frisbeePos.z + 6
      );
      this.camera.position.lerp(targetCamPos, 0.05);
      this.camera.lookAt(frisbeePos);
    } else {
      this.camera.position.lerp(this.cameraTarget, 0.08);
      const throwerPos = this.thrower.getPosition();
      // Vista más inclinada desde arriba
      this.camera.lookAt(throwerPos.x, throwerPos.y, throwerPos.z - 15);
    }

    // Check collisions during flight
    if (this.frisbee.isFlying()) {
      const frisbeePos = this.frisbee.getPosition();
      for (const obstacle of this.obstacles) {
        if (obstacle.checkCollision(frisbeePos)) {
          this.frisbee.stop();
          this.onMiss();
          break;
        }
      }
    }

    this.renderer.render(this.scene, this.camera);
  };

  public resize(width: number, height: number): void {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  public destroy(): void {
    this.renderer.dispose();
  }
}
