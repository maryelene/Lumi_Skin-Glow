export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ success: false, error: "Method Not Allowed" });
  }

  const PAYMONGO_SECRET_KEY = process.env.PAYMONGO_SECRET_KEY;
  const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  const { items, customerName, email, phone, origin } = body;

  if (!items || !items.length) {
    return res.status(400).json({ success: false, error: "Your shopping bag is empty." });
  }

  if (!PAYMONGO_SECRET_KEY) {
    return res.status(200).json({
      success: true,
      mode: "direct_gcash",
      merchantName: "Lumi Skin Glow Official",
      merchantNumber: "0917-555-8899",
      message: "Direct GCash Express Checkout active."
    });
  }

  try {
    const lineItems = items.map(item => ({
      currency: "PHP",
      amount: Math.round(Number(item.price) * 100),
      name: item.name,
      quantity: Number(item.qty)
    }));

    const authHeader = "Basic " + Buffer.from(PAYMONGO_SECRET_KEY + ":").toString("base64");
    const response = await fetch("https://api.paymongo.com/v1/checkout_sessions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": authHeader
      },
      body: JSON.stringify({
        data: {
          attributes: {
            billing: { name: customerName, email: email, phone: phone },
            send_email_receipt: true,
            show_description: true,
            show_line_items: true,
            description: "Lumi Skin Glow Beauty Order",
            line_items: lineItems,
            payment_method_types: ["gcash"],
            success_url: `${origin}/products.html?payment=success`,
            cancel_url: `${origin}/products.html?payment=cancelled`
          }
        }
      })
    });

    const result = await response.json();
    if (!response.ok) {
      return res.status(400).json({
        success: false,
        error: result.errors?.[0]?.detail || "PayMongo GCash session creation failed."
      });
    }

    return res.status(200).json({
      success: true,
      mode: "paymongo",
      checkoutUrl: result.data.attributes.checkout_url,
      sessionId: result.data.id
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}
