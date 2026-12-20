// Vercel serverless function: checks the user, enforces the monthly cap,
// then asks Claude to read the receipt photo. The Anthropic key stays here.
const CATEGORIES = ["Fuel","Maintenance & Repairs","Tires","Tolls","Parking","Insurance","Supplies","Meals","Lodging","Other"];

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });

  const { SUPABASE_URL, SUPABASE_ANON_KEY, ANTHROPIC_API_KEY } = process.env;
  const limit = parseInt(process.env.MONTHLY_LIMIT || "30", 10);
  const model = process.env.CLAUDE_MODEL || "claude-haiku-5-5";
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !ANTHROPIC_API_KEY)
    return res.status(500).json({ error: "Server is missing settings. Check Vercel environment variables." });

  const token = (req.headers.authorization || "").replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Please sign in again." });
  const sb = { apikey: SUPABASE_ANON_KEY, Authorization: "Bearer " + token };

  // 1. Who is this?
  const who = await fetch(SUPABASE_URL + "/auth/v1/user", { headers: sb });
  if (!who.ok) return res.status(401).json({ error: "Please sign in again." });

  // 2. Monthly cap
  const start = new Date(); start.setUTCDate(1); start.setUTCHours(0, 0, 0, 0);
  const cnt = await fetch(
    SUPABASE_URL + "/rest/v1/scans?select=id&created_at=gte." + start.toISOString(),
    { headers: { ...sb, Prefer: "count=exact", Range: "0-0" } }
  );
  const used = parseInt((cnt.headers.get("content-range") || "0/0").split("/")[1], 10) || 0;
  if (used >= limit)
    return res.status(429).json({ error: `You've used all ${limit} scans for this month. You can still add receipts by hand.` });

  const { image, mediaType } = req.body || {};
  if (!image) return res.status(400).json({ error: "No photo received." });
  if (image.length > 6_000_000) return res.status(413).json({ error: "Photo is too large." });

  // 3. Ask Claude
  const prompt = `Read this receipt and reply with ONLY a JSON object, no other text:
{"receipt_date":"YYYY-MM-DD or null","merchant":"store name or null","category":"one of ${CATEGORIES.join(", ")}","gallons":number or null (fuel only),"tax":number or null,"total":number or null,"notes":"short note such as items, or empty string"}
Use null for anything you cannot read. Do not guess numbers. Totals are in dollars with no currency symbol.`;

  let r;
  try {
    r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model, max_tokens: 500,
        messages: [{ role: "user", content: [
          { type: "image", source: { type: "base64", media_type: mediaType || "image/jpeg", data: image } },
          { type: "text", text: prompt }
        ] }]
      })
    });
  } catch (e) { return res.status(502).json({ error: "Could not reach the reader. Try again." }); }
  if (!r.ok) return res.status(502).json({ error: "The receipt reader had a problem. Try again or add it by hand." });

  // Count the scan only once the reader answered
  await fetch(SUPABASE_URL + "/rest/v1/scans", { method: "POST", headers: { ...sb, "content-type": "application/json" }, body: "{}" });

  const data = await r.json();
  const text = (data.content || []).map(c => c.text || "").join("");
  try {
    const parsed = JSON.parse(text.replace(/```json|```/g, "").trim());
    if (!CATEGORIES.includes(parsed.category)) parsed.category = "Other";
    return res.status(200).json({ receipt: parsed, remaining: Math.max(limit - used - 1, 0) });
  } catch (e) {
    return res.status(200).json({ receipt: null, remaining: Math.max(limit - used - 1, 0), error: "Couldn't read that one. Try a clearer photo or add it by hand." });
  }
};
