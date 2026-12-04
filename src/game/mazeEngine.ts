import * as THREE from 'three';
import type { LevelConfig, MovingObstacleConfig } from '../types/game';
import type { DirectionInput } from '../types/webxr';

interface MovingObstacleInstance {
  mesh: THREE.Mesh;
  pathPoints: THREE.Vector3[];
  segmentLengths: number[];
  totalLength: number;
  speed: number;
  radius: number;
}

/**
 * Consistent score calculation based on completion time and ball restarts.
 * - 60% of maxScore is awarded for completing the maze.
 * - 40% is a time bonus (full bonus at or under parTimeSeconds, tapering to 0 at 3x par).
 * - Each manual ball restart deducts 15 points, with a minimum floor of 25% maxScore.
 */
export function calculateLevelScore(
  level: LevelConfig,
  elapsedSeconds: number,
  restartCount: number
): number {
  const basePoints = level.maxScore * 0.6;
  const maxTimeBonus = level.maxScore * 0.4;

  let timeRatio = 1;
  if (elapsedSeconds > level.parTimeSeconds) {
    const overtime = elapsedSeconds - level.parTimeSeconds;
    const maxOvertime = level.parTimeSeconds * 2;
    timeRatio = Math.max(0, 1 - overtime / maxOvertime);
  }

  const rawScore = basePoints + maxTimeBonus * timeRatio - restartCount * 15;
  const minScore = Math.round(level.maxScore * 0.25);
  return Math.max(minScore, Math.min(level.maxScore, Math.round(rawScore)));
}

export interface PlayableMazeInstance {
  mazeGroup: THREE.Group;
  ballMesh: THREE.Mesh;
  goalMesh: THREE.Mesh;
  resetBall: () => void;
  /**
   * Advances ball physics by dt seconds using directional input relative to camera orientation.
   * Returns true if the ball has reached the finish position.
   */
  stepPhysics: (
    dt: number,
    input: DirectionInput,
    cameraWorldQuaternion: THREE.Quaternion,
    elapsedTotal: number
  ) => boolean;
}

/**
 * Builds an interactive 3D Three.js maze at tabletop scale.
 * Cell values: 1 = wall, 0 = path, 2 = start, 3 = goal.
 */
export function buildPlayableMaze(
  mazeLayout: number[][],
  cellSize = 0.048,
  movingObstacles: MovingObstacleConfig[] = [],
  wallScale = 0.94
): PlayableMazeInstance {
  if (!Number.isFinite(wallScale) || wallScale <= 0 || wallScale >= 1) {
    throw new Error('Maze wall scale must be between 0 and 1.');
  }
  const gridSize = mazeLayout.length;
  const offset = ((gridSize - 1) * cellSize) / 2;
  const halfBoard = (gridSize * cellSize) / 2;

  const mazeGroup = new THREE.Group();

  // 1. 3D Maze Floor (soft white surface + sage trim)
  const floorThickness = cellSize * 0.24;
  const floorGeo = new THREE.BoxGeometry(
    gridSize * cellSize + cellSize * 0.25,
    floorThickness,
    gridSize * cellSize + cellSize * 0.25
  );
  const floorMat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    roughness: 0.75,
    metalness: 0.05,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.y = -floorThickness / 2;
  floorMesh.receiveShadow = true;
  mazeGroup.add(floorMesh);

  // Subtle floor grid border
  const trimGeo = new THREE.BoxGeometry(
    gridSize * cellSize + cellSize * 0.32,
    floorThickness * 0.7,
    gridSize * cellSize + cellSize * 0.32
  );
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#E8F1EA',
    roughness: 0.8,
  });
  const trimMesh = new THREE.Mesh(trimGeo, trimMat);
  trimMesh.position.y = -floorThickness * 0.6;
  trimMesh.receiveShadow = true;
  mazeGroup.add(trimMesh);

  // 2. Maze Walls, Start Pad, and Finish Goal
  const wallHeight = cellSize * 0.78;
  const wallGeo = new THREE.BoxGeometry(
    cellSize * wallScale,
    wallHeight,
    cellSize * 0.94
  );
  const wallMat = new THREE.MeshStandardMaterial({
    color: '#8BAE91',
    roughness: 0.45,
    metalness: 0.05,
  });

  const padGeo = new THREE.CylinderGeometry(
    cellSize * 0.34,
    cellSize * 0.38,
    cellSize * 0.06,
    24
  );
  const startPadMat = new THREE.MeshStandardMaterial({
    color: '#A9C9DC',
    roughness: 0.4,
  });
  const goalPadMat = new THREE.MeshStandardMaterial({
    color: '#F2D58A',
    roughness: 0.3,
    emissive: '#F2D58A',
    emissiveIntensity: 0.25,
  });

  let startX = 0;
  let startZ = 0;
  let goalX = 0;
  let goalZ = 0;

  const wallCells: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> = [];
  const hazardGeo = new THREE.OctahedronGeometry(cellSize * 0.22, 0);
  const hazardMat = new THREE.MeshStandardMaterial({
    color: '#FF8A65',
    roughness: 0.28,
    metalness: 0.14,
    emissive: '#8E251A',
    emissiveIntensity: 0.32,
  });
  const movingObstacleInstances: MovingObstacleInstance[] =
    movingObstacles.map((obstacle, index) => {
      if (obstacle.path.length < 2) {
        throw new Error(
          `Moving obstacle ${index + 1} must patrol at least two path cells.`
        );
      }
      if (
        !Number.isFinite(obstacle.speedCellsPerSecond) ||
        obstacle.speedCellsPerSecond <= 0
      ) {
        throw new Error(
          `Moving obstacle ${index + 1} must have a positive finite speed.`
        );
      }

      const pathPoints = obstacle.path.map(({ row, column }) => {
        if (
          !Number.isInteger(row) ||
          !Number.isInteger(column) ||
          mazeLayout[row]?.[column] !== 0
        ) {
          throw new Error(
            `Moving obstacle ${index + 1} must use traversable maze cells.`
          );
        }

        return new THREE.Vector3(
          column * cellSize - offset,
          cellSize * 0.22,
          row * cellSize - offset
        );
      });

      for (let pointIndex = 1; pointIndex < obstacle.path.length; pointIndex++) {
        const previous = obstacle.path[pointIndex - 1];
        const current = obstacle.path[pointIndex];
        const distance =
          Math.abs(previous.row - current.row) +
          Math.abs(previous.column - current.column);
        if (distance !== 1) {
          throw new Error(
            `Moving obstacle ${index + 1} path cells must be adjacent.`
          );
        }
      }

      const segmentLengths = pathPoints.slice(1).map((point, pointIndex) =>
        point.distanceTo(pathPoints[pointIndex])
      );
      const mesh = new THREE.Mesh(hazardGeo, hazardMat);
      mesh.position.copy(pathPoints[0]);
      mesh.castShadow = true;
      mazeGroup.add(mesh);

      return {
        mesh,
        pathPoints,
        segmentLengths,
        totalLength: segmentLengths.reduce((sum, length) => sum + length, 0),
        speed: obstacle.speedCellsPerSecond * cellSize,
        radius: cellSize * 0.22,
      };
    });

  mazeLayout.forEach((row, rIdx) => {
    row.forEach((cell, cIdx) => {
      const x = cIdx * cellSize - offset;
      const z = rIdx * cellSize - offset;

      if (cell === 1) {
        const wall = new THREE.Mesh(wallGeo, wallMat);
        wall.position.set(x, wallHeight / 2, z);
        wall.castShadow = true;
        wall.receiveShadow = true;
        mazeGroup.add(wall);

        const halfWall = (cellSize * wallScale) / 2;
        wallCells.push({
          minX: x - halfWall,
          maxX: x + halfWall,
          minZ: z - halfWall,
          maxZ: z + halfWall,
        });
      } else if (cell === 2) {
        startX = x;
        startZ = z;
        const startPad = new THREE.Mesh(padGeo, startPadMat);
        startPad.position.set(x, cellSize * 0.03, z);
        startPad.receiveShadow = true;
        mazeGroup.add(startPad);
      } else if (cell === 3) {
        goalX = x;
        goalZ = z;
        const goalPad = new THREE.Mesh(padGeo, goalPadMat);
        goalPad.position.set(x, cellSize * 0.03, z);
        goalPad.receiveShadow = true;
        mazeGroup.add(goalPad);
      }
    });
  });

  // 3. Finish Crystal Marker
  const goalGeo = new THREE.OctahedronGeometry(cellSize * 0.28, 0);
  const goalMat = new THREE.MeshStandardMaterial({
    color: '#F2D58A',
    roughness: 0.2,
    metalness: 0.15,
    emissive: '#F2D58A',
    emissiveIntensity: 0.35,
  });
  const goalMesh = new THREE.Mesh(goalGeo, goalMat);
  goalMesh.position.set(goalX, cellSize * 0.45, goalZ);
  goalMesh.castShadow = true;
  mazeGroup.add(goalMesh);

  // 4. Playable 3D Ball
  const ballRadius = cellSize * 0.27;
  const ballGeo = new THREE.SphereGeometry(ballRadius, 28, 28);
  const ballMat = new THREE.MeshStandardMaterial({
    color: '#5B98BC',
    roughness: 0.22,
    metalness: 0.2,
  });
  const ballMesh = new THREE.Mesh(ballGeo, ballMat);
  ballMesh.castShadow = true;
  ballMesh.receiveShadow = true;
  ballMesh.position.set(startX, ballRadius, startZ);
  mazeGroup.add(ballMesh);

  // Physics state in maze-local XZ coordinates
  let ballX = startX;
  let ballZ = startZ;
  let velX = 0;
  let velZ = 0;

  const maxSpeed = cellSize * 4.2;
  const accel = cellSize * 22;
  const damping = 10;

  // Reusable vectors for camera-relative movement
  const invMazeQuat = new THREE.Quaternion();
  const camForwardLocal = new THREE.Vector3();
  const localRight = new THREE.Vector3();

  const resetBall = () => {
    ballX = startX;
    ballZ = startZ;
    velX = 0;
    velZ = 0;
    ballMesh.position.set(ballX, ballRadius, ballZ);
  };

  const resolveCollisions = () => {
    // Keep ball inside outer maze board boundaries
    const minBound = -halfBoard + ballRadius;
    const maxBound = halfBoard - ballRadius;
    ballX = Math.max(minBound, Math.min(maxBound, ballX));
    ballZ = Math.max(minBound, Math.min(maxBound, ballZ));

    // Circle-vs-AABB resolution against every wall block
    for (const wall of wallCells) {
      const closestX = Math.max(wall.minX, Math.min(ballX, wall.maxX));
      const closestZ = Math.max(wall.minZ, Math.min(ballZ, wall.maxZ));

      const dx = ballX - closestX;
      const dz = ballZ - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < ballRadius * ballRadius) {
        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const overlap = ballRadius - dist;
          const nx = dx / dist;
          const nz = dz / dist;
          ballX += nx * overlap;
          ballZ += nz * overlap;

          // Cancel inward velocity component
          const vn = velX * nx + velZ * nz;
          if (vn < 0) {
            velX -= vn * nx;
            velZ -= vn * nz;
          }
        } else {
          // Fallback if center is inside wall box: push out along shallowest axis
          const leftPen = Math.abs(ballX - wall.minX);
          const rightPen = Math.abs(wall.maxX - ballX);
          const topPen = Math.abs(ballZ - wall.minZ);
          const bottomPen = Math.abs(wall.maxZ - ballZ);
          const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);

          if (minPen === leftPen) ballX = wall.minX - ballRadius;
          else if (minPen === rightPen) ballX = wall.maxX + ballRadius;
          else if (minPen === topPen) ballZ = wall.minZ - ballRadius;
          else ballZ = wall.maxZ + ballRadius;
        }
      }
    }

    for (const obstacle of movingObstacleInstances) {
      const dx = ballX - obstacle.mesh.position.x;
      const dz = ballZ - obstacle.mesh.position.z;
      const minDistance = ballRadius + obstacle.radius;
      const distSq = dx * dx + dz * dz;

      if (distSq < minDistance * minDistance) {
        const dist = Math.sqrt(distSq);
        const nx = dist > 1e-5 ? dx / dist : 1;
        const nz = dist > 1e-5 ? dz / dist : 0;
        ballX = obstacle.mesh.position.x + nx * minDistance;
        ballZ = obstacle.mesh.position.z + nz * minDistance;

        const vn = velX * nx + velZ * nz;
        if (vn < 0) {
          velX -= vn * nx;
          velZ -= vn * nz;
        }
      }
    }
  };

  const updateMovingObstacles = (elapsedTotal: number) => {
    for (const obstacle of movingObstacleInstances) {
      const roundTripLength = obstacle.totalLength * 2;
      let distance = (elapsedTotal * obstacle.speed) % roundTripLength;
      if (distance > obstacle.totalLength) {
        distance = roundTripLength - distance;
      }

      let segmentIndex = 0;
      while (
        segmentIndex < obstacle.segmentLengths.length - 1 &&
        distance > obstacle.segmentLengths[segmentIndex]
      ) {
        distance -= obstacle.segmentLengths[segmentIndex];
        segmentIndex += 1;
      }

      const segmentLength = obstacle.segmentLengths[segmentIndex];
      const segmentProgress =
        segmentLength > 0 ? distance / segmentLength : 0;
      obstacle.mesh.position.lerpVectors(
        obstacle.pathPoints[segmentIndex],
        obstacle.pathPoints[segmentIndex + 1],
        segmentProgress
      );
      obstacle.mesh.rotation.set(
        elapsedTotal * 1.7,
        elapsedTotal * 2.4,
        elapsedTotal * 1.1
      );
    }
  };

  const stepPhysics = (
    dt: number,
    input: DirectionInput,
    cameraWorldQuaternion: THREE.Quaternion,
    elapsedTotal: number
  ): boolean => {
    const safeDt = Math.min(dt, 0.05);

    // Animate finish crystal gently
    goalMesh.rotation.y = elapsedTotal * 1.8;
    goalMesh.position.y = cellSize * 0.45 + Math.sin(elapsedTotal * 2.6) * (cellSize * 0.08);
    updateMovingObstacles(elapsedTotal);

    // Compute camera forward in maze-local XZ space so UP/DOWN/LEFT/RIGHT match screen orientation
    invMazeQuat.copy(mazeGroup.quaternion).invert();
    camForwardLocal
      .set(0, 0, -1)
      .applyQuaternion(cameraWorldQuaternion)
      .applyQuaternion(invMazeQuat);
    camForwardLocal.y = 0;

    if (camForwardLocal.lengthSq() < 1e-4) {
      camForwardLocal.set(0, 0, -1);
    } else {
      camForwardLocal.normalize();
    }

    localRight.set(-camForwardLocal.z, 0, camForwardLocal.x).normalize();

    const inputRight = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const inputForward = (input.up ? 1 : 0) - (input.down ? 1 : 0);

    let dirX = localRight.x * inputRight + camForwardLocal.x * inputForward;
    let dirZ = localRight.z * inputRight + camForwardLocal.z * inputForward;
    const mag = Math.hypot(dirX, dirZ);

    if (mag > 0) {
      dirX /= mag;
      dirZ /= mag;
      velX += dirX * accel * safeDt;
      velZ += dirZ * accel * safeDt;
    } else {
      const decay = Math.exp(-damping * safeDt);
      velX *= decay;
      velZ *= decay;
    }

    // Clamp max speed
    const speed = Math.hypot(velX, velZ);
    if (speed > maxSpeed) {
      velX = (velX / speed) * maxSpeed;
      velZ = (velZ / speed) * maxSpeed;
    }

    // Sub-step integration to prevent tunneling through thin walls
    const steps = 2;
    const subDt = safeDt / steps;
    for (let i = 0; i < steps; i++) {
      ballX += velX * subDt;
      ballZ += velZ * subDt;
      resolveCollisions();
    }

    // Visual rolling rotation
    ballMesh.position.set(ballX, ballRadius, ballZ);
    ballMesh.rotation.z -= (velX * safeDt) / ballRadius;
    ballMesh.rotation.x += (velZ * safeDt) / ballRadius;

    // Check finish condition
    const distToGoal = Math.hypot(ballX - goalX, ballZ - goalZ);
    return distToGoal < cellSize * 0.42;
  };

  return {
    mazeGroup,
    ballMesh,
    goalMesh,
    resetBall,
    stepPhysics,
  };
}

/**
 * Creates a soft sage-green & sky-blue placement indicator ring for surface hit-testing.
 */
export function createPlacementReticle(): THREE.Group {
  const reticle = new THREE.Group();

  const outerGeo = new THREE.RingGeometry(0.085, 0.11, 36);
  outerGeo.rotateX(-Math.PI / 2);
  const outerMat = new THREE.MeshBasicMaterial({
    color: '#8BAE91',
    side: THREE.DoubleSide,
  });
  reticle.add(new THREE.Mesh(outerGeo, outerMat));

  const innerGeo = new THREE.RingGeometry(0.035, 0.05, 32);
  innerGeo.rotateX(-Math.PI / 2);
  const innerMat = new THREE.MeshBasicMaterial({
    color: '#A9C9DC',
    side: THREE.DoubleSide,
  });
  reticle.add(new THREE.Mesh(innerGeo, innerMat));

  reticle.visible = false;
  return reticle;
}
