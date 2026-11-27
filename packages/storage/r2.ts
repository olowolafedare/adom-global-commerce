export type R2UploadResult = { key: string; publicUrl?: string };

export function createR2MediaService(env: {
  R2?: R2Bucket;
  PRIVATE_DOCUMENTS?: R2Bucket;
  PUBLIC_MEDIA_URL?: string;
}) {
  if (!env.R2) throw new Error("R2 public-media binding is not configured.");

  return {
    async putPublic(key: string, body: ArrayBuffer | ReadableStream<Uint8Array>, contentType: string): Promise<R2UploadResult> {
      await env.R2!.put(key, body, { httpMetadata: { contentType } });
      const publicUrl = env.PUBLIC_MEDIA_URL ? `${env.PUBLIC_MEDIA_URL.replace(/\/$/, "")}/${key}` : undefined;
      return { key, publicUrl };
    },
    async getPublic(key: string): Promise<R2ObjectBody | null> {
      return env.R2!.get(key);
    },
    async putPrivate(key: string, body: ArrayBuffer | ReadableStream<Uint8Array>, contentType: string): Promise<R2UploadResult> {
      if (!env.PRIVATE_DOCUMENTS) throw new Error("Private-document R2 binding is not configured.");
      await env.PRIVATE_DOCUMENTS.put(key, body, { httpMetadata: { contentType } });
      return { key };
    },
  };
}
