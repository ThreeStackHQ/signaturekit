import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "./env";

let _client: S3Client | undefined;

function client(): S3Client {
  if (_client) return _client;
  const e = env();
  _client = new S3Client({
    region: "auto",
    endpoint: `https://${e.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: e.R2_ACCESS_KEY_ID,
      secretAccessKey: e.R2_SECRET_ACCESS_KEY,
    },
  });
  return _client;
}

export async function uploadToR2(
  key: string,
  body: Buffer | Uint8Array,
  contentType: string,
): Promise<void> {
  await client().send(
    new PutObjectCommand({
      Bucket: env().R2_BUCKET_NAME,
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );
}

export async function getFromR2(key: string): Promise<Uint8Array> {
  const res = await client().send(
    new GetObjectCommand({
      Bucket: env().R2_BUCKET_NAME,
      Key: key,
    }),
  );
  return res.Body!.transformToByteArray();
}

export async function deleteFromR2(key: string): Promise<void> {
  await client().send(
    new DeleteObjectCommand({
      Bucket: env().R2_BUCKET_NAME,
      Key: key,
    }),
  );
}

export async function getPresignedUrl(
  key: string,
  expiresIn = 900,
): Promise<string> {
  return getSignedUrl(
    client(),
    new GetObjectCommand({
      Bucket: env().R2_BUCKET_NAME,
      Key: key,
    }),
    { expiresIn },
  );
}
