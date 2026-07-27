import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;

declare global {
  var __ceaMongoClientPromise: Promise<MongoClient> | undefined;
}

export function getMongoClient() {
  if (!uri) {
    throw new Error("MONGODB_URI is not configured");
  }

  if (!global.__ceaMongoClientPromise) {
    global.__ceaMongoClientPromise = new MongoClient(uri, {
      appName: "corporate-entrepreneurship-audit",
    }).connect();
  }

  return global.__ceaMongoClientPromise;
}

export async function getDatabase() {
  const client = await getMongoClient();
  return client.db(process.env.MONGODB_DB || "corporate_entrepreneurship_audit");
}
