export function buildRoadmap(user) {
  const primary = user.interests[0] || "general";
  return {
    userId: user.id,
    oneWeek: {
      title: "1 Week — Habit Formation",
      milestones: [
        "Set a daily study/skill slot and follow it at least 5 days",
        "Complete at least 8 tasks total",
        "Write a 1-page reflection: what worked, what didn’t"
      ],
      deliverables: ["Routine schedule", "Completed task checklist", "Reflection note"],
      measurableOutcomes: {
        minDaysActive: Math.min(5, user.preferredDays),
        minTasksCompleted: 8,
        targetConsistencyScore: 55
      }
    },
    oneMonth: {
      title: "1 Month — Skill Output",
      milestones: [`Finish 1 mini project in ${primary}`, "Build a resume baseline", "Increase completion rate"],
      deliverables: ["Project artifact", "Resume v1", "Weekly progress summary"],
      measurableOutcomes: { projectsCompleted: 1, targetCompletionRate: 0.6, targetConsistencyScore: 65 }
    },
    threeMonths: {
      title: "3 Months — Portfolio-ready Output",
      milestones: ["Build 2 portfolio artifacts", "Get 2 feedback rounds", "Lock a direction and next plan"],
      deliverables: ["Portfolio pack", "Feedback notes", "Next-step plan"],
      measurableOutcomes: { portfolioItems: 2, feedbackRounds: 2, targetConsistencyScore: 75 }
    }
  };
}
