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

// Cấu hình dùng đúng 1 kết nối duy nhất (maxPoolSize: 1)
// Mọi request đến đều dùng chung kết nối này, không mở thêm kết nối mới
const mongoOptions = {
  maxPoolSize: 1, // Chỉ duy nhất 1 kết nối TCP socket tới MongoDB
  minPoolSize: 1, // Luôn giữ kết nối sẵn sàng để dùng lại ngay lập tức
  serverSelectionTimeoutMS: 5000,
};

// Lưu trên globalThis để dùng chung duy nhất 1 instance xuyên suốt cả Dev lẫn Production / Hot-reload
const globalWithMongo = globalThis as unknown as {
  _mongoClient?: MongoClient;
  _mongoClientPromise?: Promise<MongoClient>;
};

if (!globalWithMongo._mongoClientPromise) {
  const client = new MongoClient(uri, mongoOptions);
  globalWithMongo._mongoClient = client;
  globalWithMongo._mongoClientPromise = client.connect().catch((err) => {
    delete globalWithMongo._mongoClientPromise;
    delete globalWithMongo._mongoClient;
    throw err;
  });
}

const clientPromise: Promise<MongoClient> = globalWithMongo._mongoClientPromise;

export default clientPromise;
