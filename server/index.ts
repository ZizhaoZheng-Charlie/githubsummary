import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { githubRouter } from "./routes/github.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.use("/api/github", githubRouter);

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Catch-all for undefined routes
app.use((req, res) => {
  res.status(404).json({
    error: `Cannot ${req.method} ${req.path}`,
    availableRoutes: [
      "GET /health",
      "GET /api/github/user",
      "GET /api/github/user/events",
      "GET /api/github/repos/:owner/:repo/commits",
      "GET /api/github/repos/:owner/:repo/pulls",
      "GET /api/github/weekly-activity",
      "GET /api/github/users/:username/weekly-report",
      "GET /api/github/users/:username/pull-request-messages",
      "GET /api/github/users/:username/commit-messages",
      "GET /api/github/users/:username/summarize",
      "POST /api/github/summarize",
    ],
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Available routes:`);
  console.log(`  GET /health`);
  console.log(`  GET /api/github/user`);
  console.log(`  GET /api/github/user/events`);
  console.log(`  GET /api/github/repos/:owner/:repo/commits`);
  console.log(`  GET /api/github/repos/:owner/:repo/pulls`);
  console.log(`  GET /api/github/weekly-activity`);
  console.log(`  GET /api/github/users/:username/weekly-report`);
  console.log(`  GET /api/github/users/:username/pull-request-messages`);
  console.log(`  GET /api/github/users/:username/commit-messages`);
  console.log(`  GET /api/github/users/:username/summarize`);
  console.log(`  POST /api/github/summarize`);
});
