/**
 * Calculate new user level based on session performance
 *
 * Progressive leveling system:
 * - Requires multiple successful sessions to level up
 * - Much slower progression at higher levels
 * - Gentler adjustments for dyslexic learners
 */
export function calculateNewUserLevel(
  currentLevel: number,
  sessionAccuracy: number, // 0 to 1 (e.g. 0.85)
  avgTimePerWord: number, // seconds (e.g., 2.5)
): number {
  let levelAdjustment = 0;

  // Determine base adjustment based on performance
  if (sessionAccuracy >= 0.95 && avgTimePerWord < 2.5) {
    // Exceptional performance (95%+ accuracy, fast typing)
    levelAdjustment = 0.05;
  } else if (sessionAccuracy >= 0.85 && avgTimePerWord < 3.0) {
    // Good performance (85%+ accuracy, reasonable speed)
    levelAdjustment = 0.03;
  } else if (sessionAccuracy >= 0.75 && avgTimePerWord < 4.0) {
    // Decent performance - small increase
    levelAdjustment = 0.01;
  } else if (sessionAccuracy >= 0.7) {
    // Acceptable - stay at current level (build fluency)
    levelAdjustment = 0;
  } else if (sessionAccuracy >= 0.5) {
    // Struggling - small decrease
    levelAdjustment = -0.02;
  } else {
    // Significant struggle - larger decrease
    levelAdjustment = -0.05;
  }

  // Apply speed penalty for slow typing (even if accurate)
  if (avgTimePerWord > 5.0 && levelAdjustment > 0) {
    levelAdjustment *= 0.5; // Half the progression if too slow
  }

  const newLevel = currentLevel + levelAdjustment;

  // Clamp between 1 and 10, round to 2 decimal places to avoid floating-point precision issues
  const clampedLevel = Math.min(Math.max(newLevel, 1), 10);
  return Math.round(clampedLevel * 100) / 100;
}

