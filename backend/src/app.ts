import express from "express";
import "./database/models/associations";

const app = express();

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

export default app;
