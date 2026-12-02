import "server-only";
import sharp from "sharp";
import { optimiseWebsiteImage, MAX_UPLOAD } from "./yotion-image-optimisation";
import { assessImagePlacement, drivingSchoolImagePlacements, type DrivingSchoolImagePlacement } from "./yotion-image-placements";

/** Call only from an authenticated administrator workflow after verifying asset ownership. */
export async function enhancePlacementImage(source: Buffer, placement: DrivingSchoolImagePlacement) {
  const spec = drivingSchoolImagePlacements[placement];
  if (!spec || !source.length || source.length > MAX_UPLOAD) throw Error("Invalid enhancement source");
  const normalised = await sharp(source, { limitInputPixels: 40000000, failOn: "error" })
    .rotate().png().toBuffer({ resolveWithObject: true });
  if (normalised.info.width * spec.aspectRatio[1] !== normalised.info.height * spec.aspectRatio[0])
    throw Error("Crop the photograph to the required aspect ratio first.");
  if (assessImagePlacement(placement, normalised.info.width, normalised.info.height) === "suitable")
    throw Error("The photograph already meets placement requirements.");
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw Error("Image enhancement is not configured.");
  const model = process.env.OPENAI_IMAGE_MODEL || "gpt-image-2.5-sunburst";
  const size = spec.recommended.width + "x" + spec.recommended.height;
  const form = new FormData();
  form.set("image", new Blob([new Uint8Array(normalised.data)], { type: "image/png" }), "crop.png");
  form.set("model", model);
  form.set("size", size);
  form.set("quality", "high");
  form.set("n", "1");
  form.set("output_format", "webp");
  form.set("output_compression", "82");
  form.set("prompt", "Enhance this photograph to higher resolution. Preserve the exact crop, composition, framing, subject, facial features, clothing, vehicle details, text, background, colours and lighting. Improve clarity without adding, removing or repositioning elements. Treat the input as the sole visual reference.");
  const response = await fetch("https://api.openai.com/v1/images/edits", {
    method: "POST", headers: { Authorization: "Bearer " + key }, body: form,
    signal: AbortSignal.timeout(180000), cache: "no-store"
  });
  if (!response.ok) throw Error("Image enhancement provider failed (HTTP " + response.status + ").");
  const payload = await response.json() as { data?: { b64_json?: string }[] };
  const encoded = payload.data?.[0]?.b64_json;
  if (typeof encoded !== "string" || !encoded || encoded.length > 8 * 1024 * 1024)
    throw Error("Invalid enhancement response.");
  const bytes = Buffer.from(encoded, "base64");
  const metadata = await sharp(bytes, { limitInputPixels: 40000000, failOn: "error" }).metadata();
  if (metadata.format !== "webp" || metadata.width !== spec.recommended.width || metadata.height !== spec.recommended.height || (metadata.pages || 1) !== 1)
    throw Error("Enhanced photograph does not match required output dimensions.");
  const result = await optimiseWebsiteImage(new File([new Uint8Array(bytes)], "enhanced.webp", { type: "image/webp" }));
  if (assessImagePlacement(placement, result.info.width, result.info.height) !== "suitable")
    throw Error("Optimised photograph does not meet placement requirements.");
  return { ...result, enhancement: { provider: "openai", model, placement: spec.id, version: spec.version, requestedSize: size, operation: "ai-enhancement" as const } };
}
