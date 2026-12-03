import { describe, expect, it } from "vitest";
import {
  isR2Path,
  R2_PATH_PREFIX,
  signR2PresignedUrl,
  stripR2Prefix,
  type R2Config,
} from "./r2-sigv4";

const TEST_CONFIG: R2Config = {
  accountId: "abc123account",
  accessKeyId: "AKIAEXAMPLEKEY",
  secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
  bucket: "private-surrenders",
};

describe("Cloudflare R2 SigV4 helpers", () => {
  it("detects and strips the r2: storage prefix", () => {
    const path = `${R2_PATH_PREFIX}user-1/id-front.jpg`;
    expect(isR2Path(path)).toBe(true);
    expect(stripR2Prefix(path)).toBe("user-1/id-front.jpg");
    expect(isR2Path("user-1/id-front.jpg")).toBe(false);
    expect(stripR2Prefix("user-1/id-front.jpg")).toBe("user-1/id-front.jpg");
  });

  it("produces a deterministic SigV4 presigned GET URL", () => {
    const fixedDate = new Date("2026-12-02T10:00:00.000Z");
    const urlStr = signR2PresignedUrl(TEST_CONFIG, {
      method: "GET",
      key: "user-1/pledge-video.mp4",
      expiresIn: 300,
      now: fixedDate,
    });
    const parsed = new URL(urlStr);
    expect(parsed.origin).toBe("https://abc123account.r2.cloudflarestorage.com");
    expect(parsed.pathname).toBe("/private-surrenders/user-1/pledge-video.mp4");
    expect(parsed.searchParams.get("X-Amz-Algorithm")).toBe("AWS4-HMAC-SHA256");
    expect(parsed.searchParams.get("X-Amz-Credential")).toBe("AKIAEXAMPLEKEY/20261202/auto/s3/aws4_request");
    expect(parsed.searchParams.get("X-Amz-Date")).toBe("20261202T100000Z");
    expect(parsed.searchParams.get("X-Amz-Expires")).toBe("300");
    expect(parsed.searchParams.get("X-Amz-SignedHeaders")).toBe("host");
    expect(parsed.searchParams.get("X-Amz-Signature")).toMatch(/^[a-f0-9]{64}$/);

    const second = signR2PresignedUrl(TEST_CONFIG, {
      method: "GET",
      key: "user-1/pledge-video.mp4",
      expiresIn: 300,
      now: fixedDate,
    });
    expect(second).toBe(urlStr);
  });

  it("binds content-type in signed headers for PUT uploads", () => {
    const urlStr = signR2PresignedUrl(TEST_CONFIG, {
      method: "PUT",
      key: "user-1/id front (1).jpg",
      expiresIn: 300,
      contentType: "image/jpeg",
      now: new Date("2026-12-02T10:00:00.000Z"),
    });
    const parsed = new URL(urlStr);
    expect(parsed.pathname).toBe("/private-surrenders/user-1/id%20front%20%281%29.jpg");
    expect(parsed.searchParams.get("X-Amz-SignedHeaders")).toBe("content-type;host");
    expect(parsed.searchParams.get("X-Amz-Signature")).toMatch(/^[a-f0-9]{64}$/);
  });
});
