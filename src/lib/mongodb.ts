import dns from "dns";
import { MongoClient } from "mongodb";

try {
  dns.setServers(["8.8.8.8", "8.8.4.4", "1.1.1.1"]);
} catch {
  // Bỏ qua nếu môi trường không hỗ trợ
}

const rawUri = process.env.MONGODB_URI;

if (!rawUri) {
  throw new Error("Please add your MONGODB_URI to .env");
}

// Chuyển đổi mongodb+srv sang direct replica set nodes để vượt triệt để lỗi DNS SRV (ECONNREFUSED) của mạng VN
function getResolvedUri(uri: string): string {
  if (!uri.startsWith("mongodb+srv://")) return uri;

  let converted = uri.replace("mongodb+srv://", "mongodb://");
  if (converted.includes("ai-bitcoin-bot.rsgmrir.mongodb.net")) {
    const directHosts =
      "ac-imqh2ab-shard-00-00.rsgmrir.mongodb.net:27017,ac-imqh2ab-shard-00-01.rsgmrir.mongodb.net:27017,ac-imqh2ab-shard-00-02.rsgmrir.mongodb.net:27017";
    converted = converted.replace("ai-bitcoin-bot.rsgmrir.mongodb.net", directHosts);
    const separator = converted.includes("?") ? "&" : "?";
    converted += `${separator}ssl=true&replicaSet=atlas-dswszf-shard-0&authSource=admin`;
  }
  return converted;
}

const uri = getResolvedUri(rawUri);

let client: MongoClient;
let clientPromise: Promise<MongoClient>;

if (process.env.NODE_ENV === "development") {
  const globalWithMongo = global as typeof globalThis & {
    _mongoClientPromise?: Promise<MongoClient>;
  };

  // Luôn tạo client mới nếu chưa có hoặc nếu vừa sửa code HMR
  client = new MongoClient(uri);
  globalWithMongo._mongoClientPromise = client.connect().catch((err) => {
    delete globalWithMongo._mongoClientPromise;
    throw err;
  });
  clientPromise = globalWithMongo._mongoClientPromise;
} else {
  client = new MongoClient(uri);
  clientPromise = client.connect();
}

export default clientPromise;
