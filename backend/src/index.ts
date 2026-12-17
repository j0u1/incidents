import { Context, Elysia } from "elysia";
import "dotenv/config";
import { env } from "prisma/config";
import { pingPong } from "./module/ping";
import cors from "@elysiajs/cors";
import { auth } from "./libs/auth";
import { tickets } from "./module/tickets";
import { statuses } from "./module/statuses";
import { settings } from "./module/settings";
import { roles } from "./module/roles";
import { users } from "./module/users";

const betterAuthView = (context: Context) => {
  if (["POST", "GET"].includes(context.request.method)) {
    return auth.handler(context.request);
  }
  context.set.status = 405;
  return "Method Not Allowed";
};

const app = new Elysia()
  .use(pingPong)
  .use(
    cors({
      origin: env("TRUSTED_URL"),
      credentials: true,
    }),
  )
  .all("/api/auth/*", betterAuthView)
  .use(tickets)
  .use(statuses)
  .use(settings)
  .use(roles)
  .use(users)
  .listen(env("BACKEND_PORT"));

console.log(`🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`);
