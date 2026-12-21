import { Hono } from "hono";
import { PROFILE } from "../content";

const router = new Hono();

router.get("/", (c) =>
  c.render(<p class="text-base leading-[1.7] text-secondary">{PROFILE}</p>),
);

export default router;
