import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
const config = z
  .object({ url: z.url(), key: z.string().min(15) })
  .safeParse({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    key: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
export const db = config.success
  ? createClient(config.data.url, config.data.key)
  : null;
