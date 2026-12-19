// 업로드 전에 사진을 줄여서 저장공간과 로딩 시간을 아낍니다. 실패하면 원본을 그대로 올려요.
async function toWebp(file: File, maxSize: number, quality: number, force: boolean): Promise<File | null> {
  try {
    if (!file.type.startsWith("image/") || file.type === "image/svg+xml") return null;
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
    if (!force && scale === 1 && file.size < 600 * 1024) { bitmap.close(); return null; }
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", quality));
    if (!blob || blob.type !== "image/webp") return null;
    if (!force && blob.size >= file.size) return null;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".webp", { type: "image/webp" });
  } catch {
    return null;
  }
}

// 본 사진: 가장 긴 변 1600px 이하 webp (이미 작으면 그대로). 움직이는 gif는 그대로 둡니다.
export async function compressImage(file: File, maxSize = 1600): Promise<File> {
  if (file.type === "image/gif") return file;
  return (await toWebp(file, maxSize, 0.86, false)) ?? file;
}

// 목록용 작은 사진(썸네일): 가장 긴 변 480px webp. 갤러리 목록이 가볍게 뜨도록 따로 저장해요.
export async function makeThumbnail(file: File, maxSize = 480): Promise<File | null> {
  return toWebp(file, maxSize, 0.8, true);
}
