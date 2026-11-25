
import { Client } from "minio";

const minioClient = new Client({
  endPoint: process.env.MINIO_ENDPOINT || "localhost",
  port: Number(process.env.MINIO_PORT || 9000),
  useSSL: process.env.MINIO_USE_SSL === "true",
  accessKey: process.env.MINIO_ROOT_USER,
secretKey: process.env.MINIO_ROOT_PASSWORD,
});

const bucketName = process.env.MINIO_BUCKET || "event-assets";

// Ensure that the event-assets bucket exists.
export const ensureBucket = async () => {
  const exists = await minioClient.bucketExists(bucketName);

  if (!exists) {
    await minioClient.makeBucket(bucketName);
    console.log(`Storage bucket created: ${bucketName}`);
  } else {
    console.log(`Storage bucket ready: ${bucketName}`);
  }
};

export { minioClient, bucketName };
