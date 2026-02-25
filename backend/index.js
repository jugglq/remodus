import { Hono } from "hono";
import { cors } from "hono/cors";
import { serve } from "@hono/node-server";
import { stream } from "hono/streaming";
import { runAgent } from "./agent.js";

const app = new Hono();
app.use(cors());

app.post("/chat", (c) =>
  stream(c, async (s) => {
    const { message } = await c.req.json();
    for await (const event of runAgent(message)) {
      await s.write(JSON.stringify(event) + "\n");
    }
  })
);

serve({ fetch: app.fetch, port: 3000 }, () =>
  console.log("listening on http://localhost:3000")
);
