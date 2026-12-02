const extensions: Record<string, string> = {
  "image/avif": "avif",
  "image/gif": "gif",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export const IMAGE_ACCEPT =
  "image/avif,image/gif,image/jpeg,image/png,image/webp,.avif,.gif,.jpeg,.jpg,.png,.webp";

const MIB = 1024 * 1024;
const MAX_IMAGES = 5;
const MAX_IMAGE_SIZE = 3 * MIB;
const MAX_IMAGE_TOTAL = 10 * MIB;
const DATABASE_NAME = "edwin-waweru-blog";
const STORE_NAME = "draft";

export type DraftImage = { file: File; suffix: string; alt: string };

function safeWords(value: string) {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function imageExtension(file: File) {
  if (Object.hasOwn(extensions, file.type)) return extensions[file.type];
  if (file.type && file.type !== "application/octet-stream") return undefined;

  const ext = file.name.split(".").at(-1)?.toLowerCase();
  return ext && Object.values(extensions).includes(ext)
    ? ext
    : ext === "jpeg"
      ? "jpg"
      : undefined;
}

export function prepareDraftImages(
  files: File[],
  existing: readonly DraftImage[],
) {
  if (existing.length + files.length > MAX_IMAGES) {
    throw new Error("Attach up to five images per post.");
  }

  const size = [...existing.map(({ file }) => file), ...files].reduce(
    (total, file) => total + file.size,
    0,
  );
  if (size > MAX_IMAGE_TOTAL) {
    throw new Error("Attachments must total 10 MiB or less.");
  }

  return files.map((file): DraftImage => {
    const extension = imageExtension(file);
    if (!extension)
      throw new Error("Choose PNG, JPEG, WebP, GIF, or AVIF images.");
    if (!file.size || file.size > MAX_IMAGE_SIZE) {
      throw new Error("Each image must contain data and be 3 MiB or smaller.");
    }

    const original = file.name.replace(/\.[^.]+$/, "");
    const label = safeWords(original).slice(0, 40).replace(/-$/, "") || "image";
    const random = crypto.randomUUID().slice(0, 8);
    return {
      file,
      suffix: `${random}-${label}.${extension}`,
      alt: label.replaceAll("-", " "),
    };
  });
}

export function attachmentPath(namespace: string, image: DraftImage) {
  return `/blog/${namespace}-${image.suffix}`;
}

let databasePromise: Promise<IDBDatabase> | undefined;

function database() {
  databasePromise ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore(STORE_NAME);
    request.onsuccess = () => {
      const connection = request.result;
      connection.onversionchange = () => {
        connection.close();
        databasePromise = undefined;
      };
      resolve(connection);
    };
    request.onerror = () => {
      databasePromise = undefined;
      reject(request.error);
    };
  });
  return databasePromise;
}

export async function loadDraftImages(): Promise<DraftImage[]> {
  const connection = await database();

  return new Promise((resolve, reject) => {
    const request = connection
      .transaction(STORE_NAME)
      .objectStore(STORE_NAME)
      .get("images");
    request.onsuccess = () => resolve(request.result ?? []);
    request.onerror = () => reject(request.error);
  });
}

export async function saveDraftImages(images: DraftImage[]) {
  const connection = await database();
  return new Promise<void>((resolve, reject) => {
    const transaction = connection.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).put(images, "images");
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
  });
}
