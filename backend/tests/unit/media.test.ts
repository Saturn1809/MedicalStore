import { v2 as cloudinary } from "cloudinary";
import { describe, expect, it } from "vitest";
import { parseEnv } from "../../src/config/env";
import {
  buildCloudinaryImageUrl,
  createMediaSignature,
  createMediaVerifier,
  MAX_IMAGE_BYTES,
} from "../../src/modules/media/media.service";
import { isStockStale } from "../../src/modules/stores/store.service";

describe("media & store unit helpers", () => {
  it("generates valid Cloudinary signature without exposing apiSecret", () => {
    const cfg = parseEnv({
      NODE_ENV: "test",
      CLOUDINARY_CLOUD_NAME: "demo-cloud",
      CLOUDINARY_API_KEY: "demo-key",
      CLOUDINARY_API_SECRET: "super-secret-value",
    });

    const sig = createMediaSignature("store123", "pharmacist", cfg);
    expect(sig.cloudName).toBe("demo-cloud");
    expect(sig.apiKey).toBe("demo-key");
    expect(sig.folder).toBe("medicalstore/store123/pharmacist");
    expect(sig.allowedFormats).toEqual(["jpg", "png", "webp"]);
    expect(sig.maxBytes).toBe(MAX_IMAGE_BYTES);
    expect(JSON.stringify(sig)).not.toContain("super-secret-value");

    const expectedSig = cloudinary.utils.api_sign_request(
      {
        timestamp: sig.timestamp,
        folder: sig.folder,
        allowed_formats: "jpg,png,webp",
      },
      "super-secret-value"
    );
    expect(sig.signature).toBe(expectedSig);
  });

  it("rejects signing when Cloudinary env vars are absent", () => {
    const cfg = parseEnv({ NODE_ENV: "test" });
    expect(() => createMediaSignature("store123", "medicine", cfg)).toThrow(
      "Cloudinary credentials are not configured"
    );
  });

  it("rejects cross-store or path-traversal publicIds during verification", async () => {
    const cfg = parseEnv({ NODE_ENV: "test" });
    const verifier = createMediaVerifier(cfg);

    await expect(
      verifier.verifyAsset(
        "storeA",
        "pharmacist",
        "medicalstore/storeB/pharmacist/photo1",
        1
      )
    ).rejects.toThrow();

    await expect(
      verifier.verifyAsset(
        "storeA",
        "pharmacist",
        "medicalstore/storeA/pharmacist/../secret",
        1
      )
    ).rejects.toThrow();

    await expect(
      verifier.verifyAsset(
        "storeA",
        "pharmacist",
        "medicalstore/storeA/pharmacist/avatar1",
        1
      )
    ).resolves.toBeUndefined();
  });

  it("builds safe Cloudinary delivery URLs", () => {
    expect(
      buildCloudinaryImageUrl(
        "medicalstore/s1/pharmacist/p1",
        42,
        "demo-cloud"
      )
    ).toBe(
      "https://res.cloudinary.com/demo-cloud/image/upload/v42/medicalstore/s1/pharmacist/p1"
    );
  });

  it("computes 5-day stale-stock flag accurately", () => {
    expect(isStockStale(null)).toBe(true);
    expect(isStockStale(new Date(Date.now() - 6 * 24 * 60 * 60 * 1000))).toBe(true);
    expect(isStockStale(new Date(Date.now() - 2 * 24 * 60 * 60 * 1000))).toBe(false);
  });
});
