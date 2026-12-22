import "server-only";

/**
 * Optional WhatsApp Cloud API (Meta) sender for automatic order updates.
 * Env: WHATSAPP_TOKEN, WHATSAPP_PHONE_ID, WHATSAPP_TEMPLATE (default "order_update"),
 * WHATSAPP_TEMPLATE_LANG (default "en"). The approved template body must take
 * three parameters: {{1}} customer name, {{2}} order code, {{3}} status update.
 * Without the env vars every send is skipped and the store works as before.
 */
export function whatsappApiConfigured() {
  return Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID);
}

function normalizePhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `91${digits}`;
  return digits.replace(/^0+/, "");
}

export async function sendWhatsAppTemplate(input: { phone: string; params: string[] }): Promise<boolean> {
  const to = normalizePhone(input.phone);
  if (!to) return false;
  if (!whatsappApiConfigured()) {
    console.info(`[whatsapp:skipped-not-configured] to=${to}`);
    return false;
  }
  try {
    const response = await fetch(`https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_ID}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: {
          name: process.env.WHATSAPP_TEMPLATE || "order_update",
          language: { code: process.env.WHATSAPP_TEMPLATE_LANG || "en" },
          components: [
            {
              type: "body",
              parameters: input.params.map((text) => ({ type: "text", text: text.slice(0, 300) })),
            },
          ],
        },
      }),
      cache: "no-store",
    });
    if (!response.ok) {
      console.error("[whatsapp:failed]", response.status, await response.text().catch(() => ""));
      return false;
    }
    return true;
  } catch (error) {
    console.error("[whatsapp:failed]", error);
    return false;
  }
}
