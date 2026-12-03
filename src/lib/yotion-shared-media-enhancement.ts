import {generateImageMetadata} from "./yotion-image-metadata-generation";
import "server-only";
import { randomUUID } from "node:crypto";
import { db } from "./yotion-db";
import { getSharedMedia, registerSharedMedia, updateSharedMedia, SHARED_MEDIA_BUCKET } from "./yotion-shared-media-repository";
import { enhancePlacementImage } from "./yotion-image-enhancement";
import { drivingSchoolImagePlacements, assessImagePlacement, type DrivingSchoolImagePlacement } from "./yotion-image-placements";

/** Administrator-only caller must authenticate and validate same-origin POST. */
export async function enhanceSharedMedia(sourceId: string, placement: DrivingSchoolImagePlacement) {
  const spec = drivingSchoolImagePlacements[placement];
  if (!spec) throw Error("Invalid placement");
  const source = await getSharedMedia(sourceId);
  if (!source || source.publication_status === "archived" || source.storage_path !== "shared/" + sourceId + ".webp")
    throw Error("Invalid enhancement source");
  if (source.width * spec.aspectRatio[1] !== source.height * spec.aspectRatio[0] ||
      assessImagePlacement(placement, source.width, source.height) !== "insufficient-resolution")
    throw Error("Only correctly cropped photographs below placement resolution can be enhanced.");
  const bucket = db().storage.from(SHARED_MEDIA_BUCKET);
  const downloaded = await bucket.download(source.storage_path);
  if (downloaded.error || !downloaded.data || downloaded.data.size !== source.file_size)
    throw Error("Source photograph unavailable");
  const result = await enhancePlacementImage(Buffer.from(await downloaded.data.arrayBuffer()), placement);
  const id = randomUUID(), path = "shared/" + id + ".webp";
  // Register a private draft first, following the existing shared crop storage lifecycle.
  // A failed upload leaves a traceable draft, never an approved or assigned asset.
  await registerSharedMedia({
    id, storage_path: path,
    label: source.label.slice(0, 126) + " — AI enhanced",
    alt_text: source.alt_text, caption: source.caption,
    width: result.info.width, height: result.info.height, file_size: result.data.length,
    asset_purpose: "website", source_media_id: sourceId,
    enhancement_spec: result.enhancement
  });
  const uploaded = await bucket.upload(path, result.data, { contentType: "image/webp", upsert: false });
  if (uploaded.error) throw Error("Enhanced upload failed; private draft retained");
 try {
 const metadata=await generateImageMetadata(result.data,placement,true);
 await updateSharedMedia({id,label:metadata.name,alt_text:metadata.altText,caption:metadata.caption,publication_status:"draft"});
 }catch(e){console.error("Shared image metadata generation failed; draft retained",e);}
 return id;
}
