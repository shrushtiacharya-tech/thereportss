// Placeholder API route for The Reports portal.
// The AI newsroom pipeline runs outside the public site; drafts reach the
// editor approval queue only after source cross-checks. No public write
// endpoints exist yet, so this route only reports service status.
export default function handler(_req: unknown, res: {
  status: (code: number) => { json: (body: unknown) => void };
}) {
  res.status(200).json({
    service: "thereports.co.in",
    status: "ok",
    publishing: "approval-gated",
  });
}
