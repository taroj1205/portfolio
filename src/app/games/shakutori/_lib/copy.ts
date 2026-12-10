import type { Lang } from "../../_lib/i18n";
import type { ShareLabels } from "../../_lib/share";

interface Copy {
  name: string;
  reading: string;
  fallback: string;
  back: string;
  mute: string;
  best: (height: string) => string;
  fastest: (time: string) => string;
  rule: {
    lead: string;
    body: string;
    start: string;
  };
  meter: { time: string; quit: string };
  call: {
    slip: string;
    fall: string;
    summit: string;
  };
  challenge: {
    received: string;
    higher: string;
    faster: string;
  };
  result: ShareLabels & {
    record: string;
    faster: string;
    cleared: string;
    falls: (count: number) => string;
    longest: (height: string) => string;
    more: (stage: string, height: string) => string;
    won: string;
    lost: string;
    tied: string;
    again: string;
    games: string;
    maker: string;
    star: string;
  };
}

export const copy: Record<Lang, Copy> = {
  en: {
    back: "Back to games",
    best: (height) => `Your best: ${height}`,
    call: {
      fall: "Meow!",
      slip: "Slip!",
      summit: "Summit!",
    },
    challenge: {
      faster: "Can you climb it faster?",
      higher: "Can you climb higher?",
      received: "Challenge",
    },
    fallback:
      "A climbing game about a very long cat. Press near its front or back paws and drag, and that end stretches toward your finger while the other paws hold on. Let go and the paws grab whatever they are touching. Move the front and back in turns, like an inchworm, from a back alley over crates, a fence and a tiled roof, then up the five roofs of a pagoda to the jewel at the top. Floors are safe, but a paw on a wall or under the eaves tires quickly, and when it lets go the cat falls.",
    fastest: (time) => `Fastest: ${time}`,
    meter: { quit: "Stop here", time: "Time" },
    mute: "Mute sound",
    name: "Inchcat",
    reading: "Inchcat",
    result: {
      again: "Climb again",
      cleared: "Reached the jewel",
      copied: "Copied",
      copyLink: "Copy link",
      falls: (count) => (count === 1 ? "Fell once" : `Fell ${count} times`),
      faster: "New fastest",
      games: "More games",
      longest: (height) => `Longest fall ${height}`,
      lost: "The challenge got further",
      maker: "About the maker",
      more: (stage, height) => `${height} more to ${stage}`,
      postX: "Post on X",
      record: "New best",
      saveImage: "Save image",
      share: "Share",
      shareImage: "Share image",
      shareLink: "Share link",
      star: "Star on GitHub",
      tied: "Exactly level with the challenge",
      won: "You beat the challenge",
    },
    rule: {
      body: "Press near a paw and drag to stretch it. Let go to grab. Move the front and back in turns, like an inchworm. Walls and eaves tire the paws, so be quick.",
      lead: "Stretch, grab, climb",
      start: "Press to start climbing",
    },
  },
  ja: {
    back: "ゲーム一覧にもどる",
    best: (height) => `ベスト ${height}`,
    call: {
      fall: "ニャーッ！",
      slip: "ズルッ",
      summit: "てっぺん！",
    },
    challenge: {
      faster: "これより速くのぼれる？",
      higher: "これより高くのぼれる？",
      received: "挑戦状",
    },
    fallback:
      "とても長いねこで塔をのぼるゲーム。前足か後ろ足の近くを押してなぞると、そっちの端が指の方へのびて、反対の足はつかまったまま。離すと、さわっている所をつかむ。尺取虫みたいに前と後ろを交互に動かして、路地から木箱、塀、瓦屋根をこえて、五重塔の屋根をのぼり、てっぺんの宝珠まで。床の上なら休めるけど、壁や軒下の足はすぐ疲れて、離れると落ちる。",
    fastest: (time) => `最速 ${time}`,
    meter: { quit: "ここでやめる", time: "タイム" },
    mute: "音を消す",
    name: "尺取ねこ",
    reading: "しゃくとりねこ",
    result: {
      again: "もう一回のぼる",
      cleared: "宝珠にとどいた",
      copied: "コピーした",
      copyLink: "リンクをコピー",
      falls: (count) => `落ちた回数 ${count}`,
      faster: "最速更新",
      games: "ほかのゲーム",
      longest: (height) => `いちばん長い落下 ${height}`,
      lost: "挑戦状のほうが上",
      maker: "つくった人",
      more: (stage, height) => `${stage}まで、あと${height}`,
      postX: "Xに投稿",
      record: "自己ベスト更新",
      saveImage: "画像を保存",
      share: "シェア",
      shareImage: "画像でシェア",
      shareLink: "リンクをシェア",
      star: "GitHubでスター",
      tied: "挑戦状とまったく同じ",
      won: "挑戦状に勝った",
    },
    rule: {
      body: "足の近くを押して、なぞった方へのばす。離すとつかむ。前と後ろを交互に動かして、尺取虫みたいにのぼる。壁や軒下は足が疲れるから、いそいで。",
      lead: "のびて、つかんで、のぼる",
      start: "押して、のぼりはじめる",
    },
  },
};
