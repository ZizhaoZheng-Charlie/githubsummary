import { Router } from "express";
import {
  getUser,
  getUserEvents,
  getRepositoryCommits,
  getRepositoryPullRequests,
  getWeeklyActivity,
  getUserWeeklyReport,
  getPullRequestMessages,
  getCommitMessages,
  summarizeWork,
  summarizeWorkFromData,
} from "../controllers/githubController.js";

const router = Router();

router.get("/user", getUser);
router.get("/user/events", getUserEvents);
router.get("/repos/:owner/:repo/commits", getRepositoryCommits);
router.get("/repos/:owner/:repo/pulls", getRepositoryPullRequests);
router.get("/weekly-activity", getWeeklyActivity);
router.get("/users/:username/weekly-report", getUserWeeklyReport);
router.get("/users/:username/pull-request-messages", getPullRequestMessages);
router.get("/users/:username/commit-messages", getCommitMessages);
router.get("/users/:username/summarize", summarizeWork);
router.post("/summarize", summarizeWorkFromData);

export { router as githubRouter };
