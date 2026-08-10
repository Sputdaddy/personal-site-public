// Vite styles its `Local:` label under CI, placing ANSI codes between the word
// and colon. Disabling color keeps the exact readiness pattern observable and
// avoids LHCI's otherwise unavoidable ten-second timeout warning.
process.env.NO_COLOR ??= "1";

module.exports = {
  ci: {
    collect: {
      startServerCommand: "npm run preview -- --host 127.0.0.1",
      startServerReadyPattern: "Local:",
      url: [
        "http://127.0.0.1:4173/",
        "http://127.0.0.1:4173/work",
        "http://127.0.0.1:4173/mind",
      ],
      numberOfRuns: 1,
      settings: {
        preset: "desktop",
      },
    },
    assert: {
      assertions: {
        "categories:performance": ["error", { minScore: 0.95 }],
        "categories:accessibility": ["error", { minScore: 0.95 }],
        "categories:best-practices": ["error", { minScore: 0.95 }],
      },
    },
  },
};
