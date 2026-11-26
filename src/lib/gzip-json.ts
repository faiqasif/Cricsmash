const JSON_TYPE = "application/json";

function isGzip(bytes: Uint8Array) {
  return bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;
}

function blobBytes(bytes: Uint8Array) {
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  return new Blob([copy]);
}

async function sourceBytes(source: Blob | Response | ArrayBuffer | Uint8Array) {
  if (source instanceof Response) return new Uint8Array(await source.arrayBuffer());
  if (source instanceof Blob) return new Uint8Array(await source.arrayBuffer());
  if (source instanceof Uint8Array) return source;
  return new Uint8Array(source);
}

export async function compressJson(data: unknown) {
  const blob = new Blob([JSON.stringify(data)], { type: JSON_TYPE });
  const compressed = blob.stream().pipeThrough(new CompressionStream("gzip"));
  return new Response(compressed).blob();
}

export async function compressJsonBytes(data: unknown) {
  return new Uint8Array(await (await compressJson(data)).arrayBuffer());
}

async function gunzipText(bytes: Uint8Array) {
  const compressed = blobBytes(bytes).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Response(compressed).text();
}

export async function decompressJson<T = unknown>(source: Blob | Response | ArrayBuffer | Uint8Array): Promise<T> {
  const bytes = await sourceBytes(source);
  const text = isGzip(bytes) ? await gunzipText(bytes) : new TextDecoder().decode(bytes);
  return JSON.parse(text) as T;
}
