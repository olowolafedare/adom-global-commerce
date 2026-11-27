import { createR2MediaService as createService } from "./r2.mjs";

export type R2UploadResult = { key: string; publicUrl?: string };

export function createR2MediaService(env: {
  R2?: R2Bucket;
  PRIVATE_DOCUMENTS?: R2Bucket;
  PUBLIC_MEDIA_URL?: string;
}) {
  return createService(env) as {
    putPublic(
      key: string,
      body: ArrayBuffer | ReadableStream<Uint8Array>,
      contentType: string,
    ): Promise<R2UploadResult>;
    getPublic(key: string): Promise<R2ObjectBody | null>;
    putPrivate(
      key: string,
      body: ArrayBuffer | ReadableStream<Uint8Array>,
      contentType: string,
    ): Promise<R2UploadResult>;
    getPrivate(key: string): Promise<R2ObjectBody | null>;
  };
}
