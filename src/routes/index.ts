// src/routes/api.ts — FULL FINAL VERSION (copy-paste this)
import { Hono } from "hono";
import { VdoCipher } from "../lib/vdo-cipher";
import { Scalar } from "@scalar/hono-api-reference";
import openapi from "../openapi.json";
import FormData from "form-data";
import { Readable } from "stream";

const apiSecret = process.env.VDO_API_SECRET;
if (!apiSecret) throw new Error("VDO_API_SECRET is required");

const vdo = new VdoCipher({ apiSecret, debug: true });

const router = new Hono();

router.get("/health", (c) => c.json({ status: "ok", time: new Date().toISOString() }));

router.post("/create-upload", async (c) => {
  const body = await c.req.json<{ title: string; folderId?: string }>();
  if (!body.title?.trim()) return c.json({ error: "title required" }, 400);
  const result = await vdo.createUpload({ title: body.title.trim(), folderId: body.folderId });
  return c.json(result);
});

router.post("/upload", async (c) => {
  try {
    const formData = await c.req.formData();
    const title = formData.get("title") as string;
    const file = formData.get("file") as File | null;

    if (!title?.trim()) return c.json({ error: "Missing title" }, 400);
    if (!file) return c.json({ error: "Missing file" }, 400);

    const creds = await vdo.createUpload({ title: title.trim() });
    const payload = creds.clientPayload;

    const form = new FormData();
    Object.entries(payload).forEach(([k, v]) => {
      if (k !== "uploadLink" && v !== undefined) form.append(k, String(v));
    });

    // THIS IS THE FIX
    const nodeStream = Readable.fromWeb((file.stream() as unknown) as any);
    form.append("file", nodeStream, {
      filename: file.name,
      contentType: file.type || "video/mp4",
      knownLength: file.size,
    });

    const res = await fetch(payload.uploadLink, {
      method: "POST",
      body: form as any,
      headers: form.getHeaders(),
      duplex: "half",
    } as any);

    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      return c.json({ error: "S3 upload failed", details: txt.slice(0, 500) }, 500);
    }

    return c.json({ success: true, videoId: creds.videoId });
  } catch (err: any) {
    console.error(err);
    return c.json({ error: err.message }, 500);
  }
});

router.post("/playback-otp", async (c) => {
  const { videoId, ttl } = await c.req.json();
  if (!videoId) return c.json({ error: "videoId required" }, 400);
  const result = await vdo.getPlaybackInfo(videoId, ttl || 7200);
  return c.json(result);
});

router.get("/videos", async (c) => {
  const limit = c.req.query("limit") ? Number(c.req.query("limit")) : undefined;
  const page = c.req.query("page") ? Number(c.req.query("page")) : undefined;
  const search = c.req.query("search");
  const folderId = c.req.query("folderId");
  const result = await vdo.listVideos({ limit, page, search, folderId });
  return c.json(result);
});

router.get("/videos/:id", (c) => vdo.getVideo(c.req.param("id")).then(r => c.json(r)));
router.patch("/videos/:id", (c) => c.req.json().then(body => vdo.updateVideo(c.req.param("id"), body)).then(r => c.json(r)));
router.delete("/videos/:id", (c) => vdo.deleteVideo(c.req.param("id")).then(() => c.json({ success: true })));
router.post("/videos/:id/move", (c) => c.req.json().then(({ folderId }) => vdo.updateVideo(c.req.param("id"), { folderId })).then(r => c.json(r)));

router.get("/search", async (c) => {
  const q = c.req.query("q");
  if (!q) return c.json({ error: "q required" }, 400);
  const r = await vdo.searchVideos(q);
  return c.json(r);
});

router.get("/docs.json", (c) => c.json(openapi));
router.get("/docs", Scalar({ content: openapi, pageTitle: "VdoCipher API" }));

export default router;