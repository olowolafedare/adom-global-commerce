export function createR2MediaService(env) {
  if (!env?.R2) throw new Error("R2 public-media binding is not configured.");

  return {
    async putPublic(key, body, contentType) {
      await env.R2.put(key, body, { httpMetadata: { contentType } });
      const publicUrl = env.PUBLIC_MEDIA_URL
        ? `${env.PUBLIC_MEDIA_URL.replace(/\/$/, "")}/${key}`
        : `/api/media/${key}`;
      return { key, publicUrl };
    },
    async getPublic(key) {
      return env.R2.get(key);
    },
    async putPrivate(key, body, contentType) {
      if (!env.PRIVATE_DOCUMENTS) {
        throw new Error("Private-document R2 binding is not configured.");
      }
      await env.PRIVATE_DOCUMENTS.put(key, body, { httpMetadata: { contentType } });
      return { key };
    },
    async getPrivate(key) {
      if (!env.PRIVATE_DOCUMENTS) {
        throw new Error("Private-document R2 binding is not configured.");
      }
      return env.PRIVATE_DOCUMENTS.get(key);
    },
  };
}
