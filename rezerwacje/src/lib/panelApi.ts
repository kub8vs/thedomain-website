import { currentUser } from "./auth";

export async function owner() {
  const u = await currentUser();
  if (!u) throw Object.assign(new Error("401"), { status: 401 });
  return u;
}
