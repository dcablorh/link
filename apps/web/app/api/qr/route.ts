import QRCode from "qrcode";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const text = url.searchParams.get("text") ?? "";
  if (!text || text.length > 1000) {
    return new Response("Invalid QR text", { status: 400 });
  }
  const svg = await QRCode.toString(text, { type: "svg", margin: 1, width: 240 });
  return new Response(svg, {
    headers: { "content-type": "image/svg+xml", "cache-control": "no-store" },
  });
}
