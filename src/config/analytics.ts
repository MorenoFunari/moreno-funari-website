const measurementIdPattern = /^G-[A-Z0-9]+$/;
const metaPixelIdPattern = /^[0-9]+$/;

const measurementId = "G-Z7E9BSCE4N";
const isMeasurementIdValid = measurementIdPattern.test(measurementId);

const metaPixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "";
const isMetaPixelIdValid = metaPixelIdPattern.test(metaPixelId);

// OCZ-01: GA4 never runs in a Vercel preview build, even when
// NEXT_PUBLIC_GA_ENABLED is set for Preview (tests must not reach real data).
const isPreviewDeployment = process.env.NEXT_PUBLIC_DEPLOYMENT_ENV === "preview";

export const analyticsConfig = {
  enabled: process.env.NEXT_PUBLIC_GA_ENABLED === "true",
  measurementId,
  gaDisableKey: `ga-disable-${measurementId}` as `ga-disable-G-${string}`,
  isMeasurementIdValid,
  isConfigured:
    process.env.NEXT_PUBLIC_GA_ENABLED === "true" && isMeasurementIdValid && !isPreviewDeployment,
  metaPixel: {
    enabled: process.env.NEXT_PUBLIC_META_PIXEL_ENABLED === "true",
    pixelId: metaPixelId,
    isPixelIdValid: isMetaPixelIdValid,
    isConfigured:
      process.env.NEXT_PUBLIC_META_PIXEL_ENABLED === "true" &&
      isMetaPixelIdValid,
  },
} as const;
