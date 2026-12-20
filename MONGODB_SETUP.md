# Sol Invictus MongoDB setup

The game API uses MongoDB for account records, login sessions, player profiles, chat, presence, and parties.

## Environment variables

Set these values for local serverless development and in the Vercel project environments:

- `MONGODB_URI`: the MongoDB connection string for the game database user.
- `MONGODB_DB`: optional database name; defaults to `solinvictusdatabase`.

`.env.example` shows the expected format. Put real values in the ignored local `.env` file and in Vercel's project environment settings. Never commit the real connection string.

The database user needs permission to read and write the game collections and create indexes. The API uses `solInvictusAccounts`, `solInvictusSessions`, `solInvictusPlayers`, `solInvictusChat`, and `solInvictusParties`.

After setting the Vercel variables, redeploy so the serverless API receives them. Verify by creating a local game account through the online hall; a successful server-backed account hides the local-only fallback message.
