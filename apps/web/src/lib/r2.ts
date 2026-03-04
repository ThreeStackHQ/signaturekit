import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl as awsGetSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "./env";

let _s3: S3Client | null = null;

function s3(): S3Client {
  if (_s3) return _s3;
  const e = env();
  _s3 = new S3Client({
    region: "auto",
    endpoint: `https://${e.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: e.R2_ACCESS_KEY_ID,
      secretAccessKey: e.R2_SECRET_ACCESS_KEY,
    },
  });
  return _s3;
}

export async function uploadBuffer(
  key: string,
  buffer: Buffer,
  contentType: string
): Promise<void> {
  await s3().send(
    new PutObjectCommand({
      Bucket: env().R2_BUCKET_NAME,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    })
  );
}

export async function getSignedUrl(
  key: string,
  expiresIn: number = 900
): Promise<string> {
  return awsGetSignedUrl(
    s3(),
    new GetObjectCommand({
      Bucket: env().R2_BUCKET_NAME,
      Key: key,
    }),
    { expiresIn }
  );
}

export async function deleteObject(key: string): Promise<void> {
  await s3().send(
    new DeleteObjectCommand({
      Bucket: env().R2_BUCKET_NAME,
      Key: key,
    })
  );
}
