export const HOME_INTRO_VIDEO_ASSET_ID =
  "7QVk2ZEpP9moAf3DLSqjiV1Nbr02Ktq24LtE8X6YwD200";

const HOME_INTRO_VIDEO_PLAYBACK_ID =
  "hcACC02E14nrQKtkS9JtFm3h7v02ff01b2tOsQKQp1o33M";

export type HomeIntroVideo = {
  assetId: string;
  playbackId: string | null;
  isReady: boolean;
};

export async function getHomeIntroVideo(): Promise<HomeIntroVideo> {
  return {
    assetId: HOME_INTRO_VIDEO_ASSET_ID,
    playbackId: HOME_INTRO_VIDEO_PLAYBACK_ID,
    isReady: true,
  };
}
