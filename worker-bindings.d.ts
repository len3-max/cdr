// D1 is optional: the current hosting manifest has no database binding.
declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
  }
}
