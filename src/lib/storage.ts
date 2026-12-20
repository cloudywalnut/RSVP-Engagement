import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { getStore } from "@netlify/blobs";

// The Blobs client cancels the body of a "not found" reply and waits for that to finish.
// Next.js splits replies in two, so the cancel never finishes and the page hangs. Reading
// the body here and passing on an empty reply leaves the client nothing to cancel.
const blobFetch: typeof fetch = async (input, init) => {
  const response = await fetch(input, { ...init, cache: "no-store" });
  if (response.status !== 404) return response;
  await response.arrayBuffer();
  return new Response(null, { status: 404 });
};

// Netlify's filesystem is read-only at runtime, so live data goes in Netlify Blobs
// there. Returns null everywhere else (npm run dev).
export function blobStore(name: string) {
  try {
    return getStore({ name, consistency: "strong", fetch: blobFetch });
  } catch (error) {
    if ((error as Error).name === "MissingBlobsEnvironmentError") return null;
    throw error;
  }
}

// One entry per key, so guests answering at the same moment can't overwrite each other.
export function jsonStore<T>(name: string) {
  const blobs = () => blobStore(name);

  const localFile = path.join(process.cwd(), ".data", `${name}.json`);

  async function readLocal(): Promise<Record<string, T>> {
    try {
      return JSON.parse(await readFile(localFile, "utf8"));
    } catch {
      return {};
    }
  }

  async function writeLocal(all: Record<string, T>) {
    await mkdir(path.dirname(localFile), { recursive: true });
    await writeFile(localFile, JSON.stringify(all, null, 2));
  }

  return {
    async get(key: string): Promise<T | null> {
      const store = blobs();
      if (store) return store.get(key, { type: "json" });
      return (await readLocal())[key] ?? null;
    },

    async set(key: string, value: T) {
      const store = blobs();
      if (store) {
        await store.setJSON(key, value);
        return;
      }
      await writeLocal({ ...(await readLocal()), [key]: value });
    },

    async remove(key: string) {
      const store = blobs();
      if (store) {
        await store.delete(key);
        return;
      }
      const { [key]: _removed, ...rest } = await readLocal();
      await writeLocal(rest);
    },

    async all(): Promise<Record<string, T>> {
      const store = blobs();
      if (!store) return readLocal();
      const { blobs: items } = await store.list();
      const entries = await Promise.all(
        items.map(async ({ key }) => [key, await store.get(key, { type: "json" })] as const),
      );
      return Object.fromEntries(entries.filter(([, value]) => value));
    },
  };
}
