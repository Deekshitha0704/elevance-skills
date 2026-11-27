# Server setup

## Connect MongoDB Atlas

1. Create a MongoDB Atlas cluster and a database user.
2. In Atlas **Network Access**, allow the IP address running this server.
3. Copy the cluster's Node.js connection string and replace the username, password, and cluster host in `.env.example`.
   URL-encode special characters in the database username or password.
4. Save the configured file as `.env` in this directory. Keep it private; `.env` is ignored by Git.

The database name in the example is `instagram`. The server accepts `MONGODB_URI`, `MONGO_URL`, or Render's `MONGO_URI` variable.

Start the server from this directory:

```sh
npm run dev
```

The server connects to MongoDB before it starts listening. If no connection string is set or Atlas cannot be reached, startup fails with a connection error.
