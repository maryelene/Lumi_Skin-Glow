export default async function handler(req, res) {
  const APPS_SCRIPT_URL = process.env.APPS_SCRIPT_URL;
  const APPS_SCRIPT_SECRET = process.env.APPS_SCRIPT_SECRET || "LUMI_SECRET_2026_KEY";
  const ADMIN_PIN = process.env.ADMIN_PIN || "202688";

  if (!APPS_SCRIPT_URL) {
    return res.status(500).json({ success: false, error: "APPS_SCRIPT_URL is not configured in Vercel." });
  }

  try {
    if (req.method === "GET") {
      const { action, pin } = req.query;
      let targetUrl = `${APPS_SCRIPT_URL}?action=public`;

      if (action === "admin") {
        if (pin !== ADMIN_PIN) {
          return res.status(401).json({ success: false, error: "Invalid Admin PIN" });
        }
        targetUrl = `${APPS_SCRIPT_URL}?action=admin&secret=${encodeURIComponent(APPS_SCRIPT_SECRET)}`;
      }

      const response = await fetch(targetUrl, { redirect: "follow" });
      const data = await response.json();
      return res.status(200).json(data);
    }

    if (req.method === "POST") {
      const payload = typeof req.body === "string" ? JSON.parse(req.body) : req.body;

      if (["update_order_status", "update_stock"].includes(payload.action)) {
        if (payload.pin !== ADMIN_PIN) {
          return res.status(401).json({ success: false, error: "Invalid Admin PIN" });
        }
      }

      payload.secret = APPS_SCRIPT_SECRET;

      const response = await fetch(APPS_SCRIPT_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
        redirect: "follow"
      });
      const data = await response.json();
      return res.status(200).json(data);
    }

    return res.status(405).json({ success: false, error: "Method Not Allowed" });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
}
