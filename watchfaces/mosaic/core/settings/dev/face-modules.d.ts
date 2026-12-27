// the two modules build-dev.ts points at the face it builds

declare module 'face:setup' {
  export const face: import('../face').FaceSetup;
}

declare module 'face:config' {
  const config: unknown[];

  export default config;
}
