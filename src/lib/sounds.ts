import winnersAsset from "@/assets/winners.mp3.asset.json";
import waterAsset from "@/assets/water-drink.mp3.asset.json";
import popAsset from "@/assets/pop.mp3.asset.json";

const cache = new Map<string, HTMLAudioElement>();

function play(url: string) {
  try {
    let audio = cache.get(url);
    if (!audio) {
      audio = new Audio(url);
      audio.preload = "auto";
      cache.set(url, audio);
    }
    audio.currentTime = 0;
    void audio.play().catch(() => {
      // Ignore playback errors (e.g. no user gesture yet, autoplay blocked).
    });
  } catch {
    // Audio unsupported — stay silent.
  }
}

export const playPop = () => play(popAsset.url);
export const playWater = () => play(waterAsset.url);
export const playWinners = () => play(winnersAsset.url);
