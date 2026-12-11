import { routeRequest } from "../src/router.js";

export default async function handler(req, res) {
  try {
    await routeRequest(req, res);
  } catch (err) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ error: "Internal server error", details: err.message }));
  }
}
