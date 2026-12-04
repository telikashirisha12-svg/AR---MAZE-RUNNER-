import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let server;
let LEVELS;
let storage;
let buildPlayableMaze;
let THREE;
let applyLevelResult;
let createInitialProgress;
let loadProgress;
let saveProgress;
let loadCurrentUser;

const localValues = new Map();
globalThis.localStorage = {
  getItem(key) {
    return localValues.get(key) ?? null;
  },
  setItem(key, value) {
    localValues.set(key, String(value));
  },
  removeItem(key) {
    localValues.delete(key);
  },
};

before(async () => {
  server = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
  });
  ({ LEVELS } = await server.ssrLoadModule('/src/data/levels.ts'));
  ({ applyLevelResult, createInitialProgress, loadProgress, saveProgress } =
    await server.ssrLoadModule('/src/services/storageService.ts'));
  ({ loadCurrentUser } = await server.ssrLoadModule('/src/services/authService.ts'));
  storage = {
    applyLevelResult,
    createInitialProgress,
    loadProgress,
    saveProgress,
  };
  ({ buildPlayableMaze } = await server.ssrLoadModule('/src/game/mazeEngine.ts'));
  THREE = await import('three');
});

after(async () => {
  await server?.close();
});

test('legacy player profile migrates without clearing saved campaign progress', () => {
  localValues.clear();
  localValues.set(
    'ar_maze_runner_user_v1',
    JSON.stringify({
      id: 'guest-local',
      displayName: 'Guest Runner',
      email: null,
      avatarColor: '#8BAE91',
      avatarInitials: 'GR',
      isGuest: true,
      createdAt: '2026-01-01T00:00:00.000Z',
    })
  );
  const savedProgress = storage.createInitialProgress().map((item, index) => ({
    ...item,
    completed: index === 0,
    bestScore: index === 0 ? 500 : null,
  }));
  localValues.set(
    'ar_maze_runner_progress_v1',
    JSON.stringify(savedProgress)
  );

  const profile = loadCurrentUser();
  assert.equal(profile.id, 'local-player');
  assert.equal(profile.displayName, 'Maze Runner');
  assert.equal(profile.avatarInitials, 'MR');
  assert.equal(profile.isLocal, true);
  assert.equal('isGuest' in profile, false);
  assert.equal(storage.loadProgress()[0].bestScore, 500);
});

function findCell(layout, value) {
  const cells = [];
  layout.forEach((row, rowIndex) => {
    row.forEach((cell, columnIndex) => {
      if (cell === value) cells.push([rowIndex, columnIndex]);
    });
  });
  return cells;
}

function hasPath(layout, start, goal) {
  const pending = [start];
  const visited = new Set([start.join(',')]);

  for (let index = 0; index < pending.length; index += 1) {
    const [row, column] = pending[index];
    if (row === goal[0] && column === goal[1]) return true;

    for (const [rowDelta, columnDelta] of [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ]) {
      const nextRow = row + rowDelta;
      const nextColumn = column + columnDelta;
      const key = `${nextRow},${nextColumn}`;
      if (
        nextRow < 0 ||
        nextColumn < 0 ||
        nextRow >= layout.length ||
        nextColumn >= layout.length ||
        layout[nextRow][nextColumn] === 1 ||
        visited.has(key)
      ) {
        continue;
      }
      visited.add(key);
      pending.push([nextRow, nextColumn]);
    }
  }

  return false;
}

function completedResult(levelId, score = 100 + levelId, timeSeconds = 20) {
  return {
    levelId,
    score,
    timeSeconds,
    completed: true,
    isSimulated: false,
    playedAt: `2026-12-02T00:00:${String(levelId).padStart(2, '0')}.000Z`,
  };
}

test('12-level campaign, maze solvability, patrols, progression and saved progress', () => {
  assert.deepEqual(
    LEVELS.map((level) => level.id),
    Array.from({ length: 12 }, (_, index) => index + 1)
  );
  assert.deepEqual(
    LEVELS.map((level) => level.name),
    [
      'Easy',
      'Easy',
      'Easy',
      'Medium',
      'Medium',
      'Medium',
      'Medium-Hard',
      'Medium-Hard',
      'Hard',
      'Hard',
      'Very Hard',
      'Final Challenge',
    ]
  );

  for (const level of LEVELS) {
    const { mazeLayout, gridSize, movingObstacles = [] } = level;
    assert.equal(mazeLayout.length, gridSize, `${level.title} row count`);
    assert.ok(
      mazeLayout.every((row) => row.length === gridSize),
      `${level.title} must be a square grid`
    );
    assert.ok(
      mazeLayout.every((row) => row.every((cell) => [0, 1, 2, 3].includes(cell))),
      `${level.title} contains an invalid cell`
    );

    const starts = findCell(mazeLayout, 2);
    const goals = findCell(mazeLayout, 3);
    assert.equal(starts.length, 1, `${level.title} must have one start`);
    assert.equal(goals.length, 1, `${level.title} must have one goal`);
    assert.ok(
      hasPath(mazeLayout, starts[0], goals[0]),
      `${level.title} goal must be reachable`
    );

    for (const [obstacleIndex, obstacle] of movingObstacles.entries()) {
      assert.ok(obstacle.path.length >= 2);
      for (let index = 0; index < obstacle.path.length; index += 1) {
        const cell = obstacle.path[index];
        assert.equal(
          mazeLayout[cell.row]?.[cell.column],
          0,
          `${level.title} hazard ${obstacleIndex + 1} must stay on open paths`
        );
        if (index > 0) {
          const previous = obstacle.path[index - 1];
          assert.equal(
            Math.abs(previous.row - cell.row) +
              Math.abs(previous.column - cell.column),
            1,
            `${level.title} hazard path cells must be adjacent`
          );
        }
      }
    }

    const maze = buildPlayableMaze(
      mazeLayout,
      0.048,
      movingObstacles,
      level.wallScale
    );
    const patrolMeshes = maze.mazeGroup.children.filter(
      (child) =>
        child.type === 'Mesh' &&
        child.geometry.type === 'OctahedronGeometry' &&
        child !== maze.goalMesh
    );
    assert.equal(
      patrolMeshes.length,
      movingObstacles.length,
      `${level.title} must render all configured patrols`
    );
    if (patrolMeshes.length > 0) {
      const startPosition = patrolMeshes[0].position.clone();
      maze.stepPhysics(
        0.016,
        { up: false, down: false, left: false, right: false },
        new THREE.Quaternion(),
        0.5
      );
      assert.notDeepEqual(
        patrolMeshes[0].position.toArray(),
        startPosition.toArray(),
        `${level.title} patrol must move during gameplay`
      );
    }
  }

  localValues.clear();
  const legacyProgress = storage.createInitialProgress()
    .slice(0, 8)
    .map((item, index) => ({
      ...item,
      completed: index < 2,
      bestScore: index < 2 ? 400 + index : null,
      bestTimeSeconds: index < 2 ? 45 + index : null,
      attempts: index < 2 ? 3 : 0,
    }));
  localValues.set(
    'ar_maze_runner_progress_v1',
    JSON.stringify(legacyProgress)
  );
  const migrated = storage.loadProgress();
  assert.equal(migrated.length, 12);
  assert.equal(migrated[0].bestScore, 400);
  assert.equal(migrated[1].bestTimeSeconds, 46);
  assert.equal(migrated[2].unlocked, true);
  assert.equal(migrated[3].unlocked, false);
  assert.ok(migrated.slice(8).every((item) => !item.unlocked));

  localValues.clear();
  let progress = storage.createInitialProgress();
  assert.deepEqual(
    progress.filter((item) => item.unlocked).map((item) => item.levelId),
    [1]
  );
  assert.throws(
    () => storage.applyLevelResult(progress, completedResult(2)),
    /locked or unknown level 2/
  );

  for (let levelId = 1; levelId <= 12; levelId += 1) {
    assert.equal(
      progress.find((item) => item.levelId === levelId).unlocked,
      true,
      `Level ${levelId} should unlock in order`
    );
    progress = storage.applyLevelResult(progress, completedResult(levelId));
    assert.equal(
      progress.find((item) => item.levelId === levelId).completed,
      true
    );
    if (levelId < 12) {
      assert.equal(
        progress.find((item) => item.levelId === levelId + 1).unlocked,
        true,
        `Completing Level ${levelId} should unlock Level ${levelId + 1}`
      );
    }
    if (levelId < 11) {
      assert.equal(
        progress.find((item) => item.levelId === levelId + 2).unlocked,
        false,
        `Completing Level ${levelId} must not skip a level`
      );
    }
  }

  const beforeReplay = progress.map((item) => ({ ...item }));
  const replayed = storage.applyLevelResult(
    progress,
    completedResult(6, 1, 999)
  );
  for (const item of replayed) {
    const previous = beforeReplay.find((entry) => entry.levelId === item.levelId);
    if (item.levelId === 6) {
      assert.equal(item.attempts, previous.attempts + 1);
      assert.equal(item.bestScore, previous.bestScore);
      assert.equal(item.bestTimeSeconds, previous.bestTimeSeconds);
    } else {
      assert.deepEqual(item, previous);
    }
  }
  assert.deepEqual(
    storage.loadProgress().map((item) => item.completed),
    Array(12).fill(true),
    'all completed levels should survive reload'
  );

  const replayMaze = buildPlayableMaze(LEVELS[0].mazeLayout);
  const startPosition = replayMaze.ballMesh.position.clone();
  const camera = new THREE.Quaternion();
  for (let frame = 0; frame < 20; frame += 1) {
    replayMaze.stepPhysics(
      0.05,
      { up: false, down: false, left: false, right: true },
      camera,
      frame * 0.05
    );
  }
  assert.notDeepEqual(replayMaze.ballMesh.position.toArray(), startPosition.toArray());
  replayMaze.resetBall();
  assert.deepEqual(replayMaze.ballMesh.position.toArray(), startPosition.toArray());
});
