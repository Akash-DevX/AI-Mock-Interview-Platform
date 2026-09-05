# Deployment

The project can be deployed as one Next.js application.

## PostgreSQL
Create a PostgreSQL database with a provider such as Neon, Supabase or Render and copy its connection string into `DATABASE_URL`.

## Vercel
Set:
- DATABASE_URL
- JWT_SECRET
- NEXTAUTH_URL
- OPENAI_API_KEY (optional)
- MAX_FILE_SIZE (optional)

Then deploy. After the first deployment, run `npx prisma migrate deploy` against the production database if migrations have not already been applied.

Do not expose the JWT secret or OpenAI key to browser/client code.
