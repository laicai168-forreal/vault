import { ImageManipulator, SaveFormat } from "expo-image-manipulator";

// JPEG is supported by the API and browsers, including when iPhone photos are HEIC.
export async function prepareListingPhoto(photo: {
  uri: string;
  width?: number;
  height?: number;
}) {
  const context = ImageManipulator.manipulate(photo.uri);
  let image: Awaited<ReturnType<typeof context.renderAsync>> | undefined;
  try {
    if (photo.width && photo.height) {
      if (Math.max(photo.width, photo.height) > 2048) {
        context.resize(
          photo.width >= photo.height ? { width: 2048 } : { height: 2048 },
        );
      }
    } else {
      context.resize({ width: 1600 });
    }
    image = await context.renderAsync();
    return await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.85 });
  } finally {
    image?.release();
    context.release();
  }
}
