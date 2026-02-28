import { Hono } from "hono";
import { cors } from "hono/cors";
import { serve } from "@hono/node-server";
import { stream } from "hono/streaming";
import { runAgent, runItineraryAgent } from "./agent.js";

const app = new Hono();
app.use(cors());

app.post("/chat", (c) =>
  stream(c, async (s) => {
    const { message, selected_entity_ids } = await c.req.json();

    // If selected_entity_ids is provided, run itinerary generation
    if (selected_entity_ids?.length > 0) {
      for await (const event of runItineraryAgent(message, selected_entity_ids)) {
        await s.write(JSON.stringify(event) + "\n");
      }
    } else {
      // Otherwise, run entity collection
      for await (const event of runAgent(message)) {
        await s.write(JSON.stringify(event) + "\n");
      }
    }
  })
);

serve({ fetch: app.fetch, port: 3000 }, () =>
  console.log("listening on http://localhost:3000")
);
