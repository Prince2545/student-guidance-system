export function buildRoadmap(user, { careerId, subjectStream } = {}) {
  const primary = subjectStream || user.interests[0] || "general";
  const behaviorMetrics = user.behaviorMetrics || { completionRate: 0.5, streak: 0, consistencyScore: 50 };
  const streak = Number(behaviorMetrics.streak || 0);
  const completionRate = Number(behaviorMetrics.completionRate || 0);
  const consistencyScore = Number(behaviorMetrics.consistencyScore || 50);

  const nextMilestone = (() => {
    if (streak < 3) return "Reach a 3-day streak";
    if (completionRate < 0.6) return "Complete 6 missions this week";
    return "Ship 1 portfolio-ready artifact";
  })();

  return {
    userId: user.id,
    summary: {
      focus: primary,
      currentStreak: streak,
      completionRate,
      consistencyScore,
      nextMilestone
    },
    oneWeek: {
      title: `1 Week — Momentum in ${primary}`,
      milestones: [
        "Complete your daily mission for the majority of days",
        "Add one short note: what you learned + what to improve",
        "Collect 1 resource: link or attachment for the next mission"
      ],
      deliverables: ["Mission checklist", "Reflection note", "1 resource saved"],
      measurableOutcomes: {
        minDaysActive: Math.min(5, user.preferredDays || 5),
        targetCompletionRate: 0.6,
        targetConsistencyScore: 58,
        currentStreak: streak
      }
    },
    oneMonth: {
      title: `1 Month — Skill Output in ${primary}`,
      milestones: [
        "Finish one mini output you can show (draft/proof)",
        "Improve it once based on feedback or your own critique",
        "Write a brief ‘before vs after’ reflection"
      ],
      deliverables: ["Improved draft", "Reflection note", "Next-step plan"],
      measurableOutcomes: {
        projectsCompleted: 1,
        targetCompletionRate: 0.7,
        targetConsistencyScore: 68
      }
    },
    threeMonths: {
      title: `3 Months — Portfolio-ready Output`,
      milestones: [
        "Create 2 portfolio artifacts from your career-aligned missions",
        "Get 2 feedback rounds (mentor/peer or self-review)",
        "Pick your next direction and set the next 30-day plan"
      ],
      deliverables: ["Portfolio pack", "Feedback notes", "Next-step plan"],
      measurableOutcomes: {
        portfolioItems: 2,
        feedbackRounds: 2,
        targetConsistencyScore: 78,
        careerId: careerId || null
      }
    }
  };
}
