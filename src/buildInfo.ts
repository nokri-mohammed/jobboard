import pkg from "../package.json";

// scripts/build.ts fills these in; both stay empty when run from the sources.
declare const BUILD_TIME: string;
declare const BUILD_COMMIT: string;

export const buildInfo = () => ({
  version: pkg.version,
  built: typeof BUILD_TIME === "string" ? BUILD_TIME : "",
  commit: typeof BUILD_COMMIT === "string" ? BUILD_COMMIT : "",
});
export type BuildInfo = ReturnType<typeof buildInfo>;
