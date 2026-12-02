# Vercel deployment

This project is configured as an Express serverless deployment through `api/index.js`.

1. Create a PostgreSQL database (Neon, Supabase, or Vercel Postgres).
2. Run [db/init.sql](db/init.sql) against that database.
3. Import the repository into Vercel with the repository root as the project root.
4. Add this environment variable in Vercel:

   `DATABASE_URL=postgresql://...`

5. Deploy. The visitor app is served from `/`, the admin app from `/admin`, and APIs from `/api/*`.

The database must be PostgreSQL because Vercel functions do not provide reliable persistent local disk storage.
