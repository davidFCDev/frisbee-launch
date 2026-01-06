import * as THREE from "three";

export class Field {
  private scene: THREE.Scene;
  private ground: THREE.Mesh;
  private lines: THREE.Group;
  private baseZ = 0;
  private fieldLength = 300;
  private fieldWidth = 14;
  private lineSpacing = 25; // Distance between yard lines (mismo que baseDistance)

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.lines = new THREE.Group();

    // Create ground
    const groundGeometry = new THREE.PlaneGeometry(
      this.fieldWidth,
      this.fieldLength
    );
    const groundMaterial = new THREE.MeshLambertMaterial({
      color: 0x2ecc71,
      side: THREE.DoubleSide,
    });

    this.ground = new THREE.Mesh(groundGeometry, groundMaterial);
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.position.y = 0;
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);

    // Create field lines
    this.createFieldLines();

    // Create side boundaries
    this.createBoundaries();

    // Create audience/stands
    this.createStands();
  }

  private createFieldLines(): void {
    const lineMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });

    // Create yard lines
    for (
      let z = -this.fieldLength / 2;
      z <= this.fieldLength / 2;
      z += this.lineSpacing
    ) {
      const lineGeometry = new THREE.PlaneGeometry(this.fieldWidth, 0.2);
      const line = new THREE.Mesh(lineGeometry, lineMaterial);
      line.rotation.x = -Math.PI / 2;
      line.position.set(0, 0.01, z);
      this.lines.add(line);

      // Add small distance markers
      const markerGeometry = new THREE.PlaneGeometry(0.5, 0.3);
      const leftMarker = new THREE.Mesh(markerGeometry, lineMaterial);
      leftMarker.rotation.x = -Math.PI / 2;
      leftMarker.position.set(-this.fieldWidth / 2 + 1, 0.01, z + 1);
      this.lines.add(leftMarker);

      const rightMarker = new THREE.Mesh(markerGeometry, lineMaterial);
      rightMarker.rotation.x = -Math.PI / 2;
      rightMarker.position.set(this.fieldWidth / 2 - 1, 0.01, z + 1);
      this.lines.add(rightMarker);
    }

    // Side lines
    const sideLineGeometry = new THREE.PlaneGeometry(0.15, this.fieldLength);

    const leftLine = new THREE.Mesh(sideLineGeometry, lineMaterial);
    leftLine.rotation.x = -Math.PI / 2;
    leftLine.position.set(-this.fieldWidth / 2, 0.01, 0);
    this.lines.add(leftLine);

    const rightLine = new THREE.Mesh(sideLineGeometry, lineMaterial);
    rightLine.rotation.x = -Math.PI / 2;
    rightLine.position.set(this.fieldWidth / 2, 0.01, 0);
    this.lines.add(rightLine);

    this.scene.add(this.lines);
  }

  private createBoundaries(): void {
    // Invisible walls to bound the field visually
    const boundaryMaterial = new THREE.MeshLambertMaterial({
      color: 0x1a5c32,
      transparent: true,
      opacity: 0.8,
    });

    const boundaryGeometry = new THREE.BoxGeometry(1, 0.5, this.fieldLength);

    const leftBoundary = new THREE.Mesh(boundaryGeometry, boundaryMaterial);
    leftBoundary.position.set(-this.fieldWidth / 2 - 0.5, 0.25, 0);
    this.scene.add(leftBoundary);

    const rightBoundary = new THREE.Mesh(boundaryGeometry, boundaryMaterial);
    rightBoundary.position.set(this.fieldWidth / 2 + 0.5, 0.25, 0);
    this.scene.add(rightBoundary);
  }

  private createStands(): void {
    // Simple audience stands on both sides
    const standMaterial = new THREE.MeshLambertMaterial({ color: 0x8e44ad });
    const standGeometry = new THREE.BoxGeometry(3, 2, this.fieldLength * 0.8);

    const leftStand = new THREE.Mesh(standGeometry, standMaterial);
    leftStand.position.set(-this.fieldWidth / 2 - 3, 1, 0);
    this.scene.add(leftStand);

    const rightStand = new THREE.Mesh(standGeometry, standMaterial);
    rightStand.position.set(this.fieldWidth / 2 + 3, 1, 0);
    this.scene.add(rightStand);

    // Add simple audience dots
    this.createAudienceDots(leftStand.position, true);
    this.createAudienceDots(rightStand.position, false);
  }

  private createAudienceDots(standPos: THREE.Vector3, isLeft: boolean): void {
    const colors = [0xe74c3c, 0x3498db, 0xf1c40f, 0x2ecc71, 0x9b59b6];

    for (let i = 0; i < 50; i++) {
      const dotGeometry = new THREE.SphereGeometry(0.2, 8, 8);
      const dotMaterial = new THREE.MeshLambertMaterial({
        color: colors[Math.floor(Math.random() * colors.length)],
      });

      const dot = new THREE.Mesh(dotGeometry, dotMaterial);

      const xOffset = (Math.random() - 0.5) * 2;
      const yOffset = Math.random() * 1.5 + 0.5;
      const zOffset = (Math.random() - 0.5) * this.fieldLength * 0.7;

      dot.position.set(
        standPos.x + xOffset,
        standPos.y + yOffset,
        standPos.z + zOffset
      );

      this.scene.add(dot);
    }
  }

  public moveForward(distance: number): void {
    this.baseZ -= distance;

    // Move ground
    this.ground.position.z = this.baseZ;

    // Move lines
    this.lines.position.z = this.baseZ;
  }

  public getWidth(): number {
    return this.fieldWidth;
  }
}
