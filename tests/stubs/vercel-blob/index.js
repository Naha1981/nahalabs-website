// In-memory stand-in for @vercel/blob, used by the tests so an order is stored
// nowhere real. Link it before running them:
//   ln -s ../../tests/stubs/vercel-blob node_modules/@vercel/blob
const store = new Map();
globalThis.__blobs = store;
export async function put(path, body) { store.set(path, typeof body === "string" ? body : String(body)); return { url: "https://stub.invalid/" + path, pathname: path }; }
export async function get() { return null; }
export async function list() { return { blobs: [], hasMore: false }; }
export async function del() {}
