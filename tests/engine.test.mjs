import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

// Strip TypeScript types minimally using Node v24 native TS loader/import!
const { EXERCISE_CATALOG } = await import('../src/engine/exerciseCatalog.ts');
const { generateFourWeekProgram } = await import('../src/engine/programGenerator.ts');
const { applyCompletedWorkoutToProfile, computeLevelProgress } = await import('../src/engine/gamificationEngine.ts');

test('Zero-Equipment Rule: every exercise uses strictly bodyweight or household items', () => {
  const allowedProps = new Set(['none', 'chair', 'wall', 'towel']);
  assert.ok(EXERCISE_CATALOG.length >= 10, 'Catalog should contain >=10 exercises');
  for (const ex of EXERCISE_CATALOG) {
    assert.ok(allowedProps.has(ex.householdProp), `Disallowed equipment on ${ex.id}: ${ex.householdProp}`);
    assert.ok(ex.primaryMuscles.length >= 1, `${ex.id} must highlight >=1 primary muscle`);
    assert.ok(ex.secondaryMuscles.length >= 1, `${ex.id} must highlight >=1 secondary muscle`);
  }
});

test('Dynamic Age & Fitness Profiling: generates valid 4-week (28-day) programs for Kids, Adults, and Seniors', () => {
  const ages = ['kids_teens', 'adults', 'seniors'];
  const levels = ['beginner', 'intermediate', 'advanced'];

  for (const age of ages) {
    for (const lvl of levels) {
      const prog = generateFourWeekProgram(age, lvl);
      assert.equal(prog.weeks.length, 4);
      const allDays = prog.weeks.flatMap((w) => w.days);
      assert.equal(allDays.length, 28);

      for (const day of allDays) {
        assert.ok(day.exercises.length >= 2);
        for (const slot of day.exercises) {
          const ex = EXERCISE_CATALOG.find((e) => e.id === slot.exerciseId);
          assert.ok(ex, `Missing exercise ${slot.exerciseId}`);
          assert.ok(
            ex.supportedAges.includes(age),
            `Unsafe exercise ${ex.id} assigned to demographic ${age}`
          );
          if (age === 'seniors') {
            assert.equal(
              ex.impactLevel,
              'zero_impact',
              `Seniors must only receive zero-impact exercises, got ${ex.id}`
            );
          }
        }
      }
    }
  }
});

test('Gamification Engine: increments consecutive daily streaks and computes XP level-ups', () => {
  let profile = {
    uid: 'test_u1',
    ageGroup: 'seniors',
    ageYears: 68,
    fitnessLevel: 'beginner',
    xp: 200,
    level: 1,
    currentStreak: 0,
    longestStreak: 0,
    lastWorkoutDate: null,
    completedDates: [],
    unlockedAnatomyIds: [],
    unlockedBonusRoutines: [],
    createdAtIso: '2026-11-25T10:00:00Z',
    updatedAtIso: '2026-11-25T10:00:00Z',
  };

  const day1 = applyCompletedWorkoutToProfile(profile, 600, 4, '2026-11-25');
  assert.equal(day1.updatedProfile.currentStreak, 1);
  assert.equal(day1.leveledUp, true);
  assert.equal(day1.updatedProfile.level, 2);

  const day2 = applyCompletedWorkoutToProfile(day1.updatedProfile, 600, 4, '2026-11-26');
  assert.equal(day2.updatedProfile.currentStreak, 2);
  assert.equal(day2.updatedProfile.longestStreak, 2);

  // Gap of 3 days resets currentStreak to 1 while preserving longestStreak = 2
  const afterGap = applyCompletedWorkoutToProfile(day2.updatedProfile, 600, 4, '2026-11-29');
  assert.equal(afterGap.updatedProfile.currentStreak, 1);
  assert.equal(afterGap.updatedProfile.longestStreak, 2);

  const lvlInfo = computeLevelProgress(afterGap.updatedProfile.xp);
  assert.ok(lvlInfo.level >= 2);
});

test('Project Security & Mobile PWA Artifacts exist', () => {
  const gitignore = fs.readFileSync(path.join(rootDir, '.gitignore'), 'utf8');
  assert.ok(gitignore.includes('.env'));
  assert.ok(gitignore.includes('*.key'));
  assert.ok(fs.existsSync(path.join(rootDir, 'web-preview', 'manifest.webmanifest')));
  assert.ok(fs.existsSync(path.join(rootDir, 'web-preview', 'sw.js')));
  assert.ok(fs.existsSync(path.join(rootDir, 'web-preview', 'anatomy3d.js')));
});
