# Deployment

The project can be deployed as a single Next.js application.

## PostgreSQL

Create a PostgreSQL database using a provider such as Neon, Supabase, or Render and add the connection string to `DATABASE_URL`.

## Environment Variables

Configure the following variables in your deployment platform:

- `DATABASE_URL`
- `JWT_SECRET`
- `OPENAI_API_KEY`
- `MAX_FILE_SIZE`

## Vercel

Deploy the Next.js application to Vercel and configure the required environment variables in the project settings.

After deployment, apply the Prisma database schema using:

```bash
npx prisma db push