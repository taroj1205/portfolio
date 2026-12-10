import type { Metadata } from "next";
import { headers } from "next/headers";

import { BladeArt } from "./_components/blade-art";
import { BrushArt } from "./_components/brush-art";
import { CandyArt } from "./_components/candy-art";
import { CheeseArt } from "./_components/cheese-art";
import { CutArt } from "./_components/cut-art";
import { EraserArt } from "./_components/eraser-art";
import { EyeballArt } from "./_components/eyeball-art";
import type { Game } from "./_components/game-card";
import { GamesIndex } from "./_components/games-index";
import { GoldfishArt } from "./_components/goldfish-art";
import { KadouchiArt } from "./_components/kadouchi-art";
import { KakigoriArt } from "./_components/kakigori-art";
import { MergeArt } from "./_components/merge-art";
import { MochiArt } from "./_components/mochi-art";
import { PauseArt } from "./_components/pause-art";
import { ScaleArt } from "./_components/scale-art";
import { ShakutoriArt } from "./_components/shakutori-art";
import { SkipArt } from "./_components/skip-art";
import { SparkArt } from "./_components/spark-art";
import { langFromHeader } from "./_lib/i18n";
import { copy as cheese } from "./cheese/_lib/copy";
import { copy as enso } from "./enso/_lib/copy";
import { copy as hoshiai } from "./hoshiai/_lib/copy";
import { copy as iai } from "./iai/_lib/copy";
import { copy as itto } from "./itto/_lib/copy";
import { kinds } from "./itto/_lib/foods";
import { copy as kadouchi } from "./kadouchi/_lib/copy";
import { prizeIds } from "./kadouchi/_lib/prizes";
import { copy as kakigori } from "./kakigori/_lib/copy";
import { syrupIds } from "./kakigori/_lib/syrups";
import { copy as katanuki } from "./katanuki/_lib/copy";
import { copy as keshibo } from "./keshibo/_lib/copy";
import { copy as kingyo } from "./kingyo/_lib/copy";
import { copy as ma } from "./ma/_lib/copy";
import { copy as mebunryo } from "./mebunryo/_lib/copy";
import { ROUNDS } from "./mebunryo/_lib/puzzles";
import { copy as mizukiri } from "./mizukiri/_lib/copy";
import { copy as mochitsuki } from "./mochitsuki/_lib/copy";
import { copy as senko } from "./senko/_lib/copy";
import { copy as shakutori } from "./shakutori/_lib/copy";
import { stages } from "./shakutori/_lib/course";
import { copy as tenbin } from "./tenbin/_lib/copy";
import { items } from "./tenbin/_lib/items";

const GAMES: Game[] = [
  {
    art: <SkipArt />,
    blurb: {
      en: "Flick a stone across the river, then tap as it touches down to keep it skipping toward the Milky Way.",
      ja: "スマホで石を川にはじいて、着水の瞬間にタップ。天の川まで跳ねさせよう。",
    },
    href: "/games/mizukiri",
    tags: [
      { en: "Flick & tap", ja: "はじく・タップ" },
      { en: "Stones & tuning", ja: "石と調整" },
      { en: "Challenge a friend", ja: "友だちに挑戦" },
    ],
    title: { en: mizukiri.en.name, ja: mizukiri.ja.name },
  },
  {
    art: <MergeArt />,
    blurb: {
      en: "Drop stars into the ring. Matching ones merge into the next size up, from stardust to a black hole.",
      ja: "輪の中に星を落として、同じ星同士をくっつける。星屑からブラックホールまで育てよう。",
    },
    href: "/games/hoshiai",
    tags: [
      { en: "Drag & drop", ja: "なぞって落とす" },
      { en: "Merge & chain", ja: "合体・連鎖" },
      { en: "11 bodies", ja: "11の天体" },
    ],
    title: { en: hoshiai.en.name, ja: hoshiai.ja.name },
  },
  {
    art: <SparkArt />,
    blurb: {
      en: "Hold the screen to keep a sparkler burning. Keep still so the fireball doesn't drop before the last sparks.",
      ja: "押しているあいだだけ火がともる。火玉を落とさずに、散り菊まで持たせよう。",
    },
    href: "/games/senko",
    tags: [
      { en: "Press & hold", ja: "長押し" },
      { en: "Timed to 0.01s", ja: "0.01秒を競う" },
      { en: "Same-stick challenge", ja: "同じ一本で挑戦" },
    ],
    title: { en: senko.en.name, ja: senko.ja.name },
  },
  {
    art: <BrushArt />,
    blurb: {
      en: "Draw a circle in one brush stroke. Let go, and see how close to perfect it is, to one decimal place.",
      ja: "筆で一筆、まるを描く。離すと、真円にどれだけ近いかが小数1桁の％で出る。",
    },
    href: "/games/enso",
    tags: [
      { en: "One stroke", ja: "一筆書き" },
      { en: "Ink & brush", ja: "墨と筆" },
      { en: "Challenge a friend", ja: "友だちに挑戦" },
    ],
    title: { en: enso.en.name, ja: enso.ja.name },
  },
  {
    art: <PauseArt />,
    blurb: {
      en: "Stop the timer at exactly 10.00 seconds. It vanishes after 3, so the rest is down to your inner clock.",
      ja: "10.00秒ぴったりで止める。タイマーは3秒で消えるから、あとは体内時計だけが頼り。",
    },
    href: "/games/ma",
    tags: [
      { en: "Press & stop", ja: "押して止める" },
      { en: "Timed to 0.01s", ja: "0.01秒を競う" },
      { en: "Daily target", ja: "今日のお題" },
    ],
    title: { en: ma.en.name, ja: ma.ja.name },
  },
  {
    art: <BladeArt />,
    blurb: {
      en: "Two samurai wait in silence. Draw the moment 「！」 appears, and don't fall for the cat. Solo against five, or two players on one screen.",
      ja: "静寂のなか、「！」が出た瞬間に斬る。猫や落ち葉につられたらお手つき。ひとりで五人抜きか、ふたりで対決。",
    },
    href: "/games/iai",
    tags: [
      { en: "Reaction time", ja: "反射神経" },
      { en: "Two players", ja: "ふたりで対決" },
      { en: "Challenge a friend", ja: "友だちに挑戦" },
    ],
    title: { en: iai.en.name, ja: iai.ja.name },
  },
  {
    art: <CandyArt />,
    blurb: {
      en: "Trace the pressed line on a festival candy with a needle to cut the shape out. Too fast, or off the line, and it cracks.",
      ja: "お祭りの型抜きを、針でなぞって抜く。速すぎても、はみ出しても割れる。",
    },
    href: "/games/katanuki",
    tags: [
      { en: "Trace", ja: "なぞる" },
      { en: "Fastest time", ja: "最速タイム" },
      { en: "Challenge a friend", ja: "友だちに挑戦" },
    ],
    title: { en: katanuki.en.name, ja: katanuki.ja.name },
  },
  {
    art: <CutArt />,
    blurb: {
      en: "One piece of Japanese food, one straight swipe. The split is measured by area to 0.1%, from tofu and taiyaki to a skewer of dango, and now and then a rare one turns up.",
      ja: "食べものをひとつ、まっすぐ一刀で真っ二つ。豆腐から鯛焼き、三色団子まで、面積の比を0.1%まで測る。たまにレアなものも出る。",
    },
    href: "/games/itto",
    tags: [
      { en: "One swipe", ja: "ひと振り" },
      { en: `${kinds.length} foods`, ja: `${kinds.length}種の食べもの` },
      { en: "Rare finds", ja: "たまにレア" },
    ],
    title: { en: itto.en.name, ja: itto.ja.name },
  },
  {
    art: <MochiArt />,
    blurb: {
      en: "Pound the mochi on the beat while your partner turns it. The tempo keeps rising, so don't hit their hand.",
      ja: "拍に合わせて杵でつく。拍のあいだは相方が返す。どんどん速くなるなかで、手をつかずに何回つけるか。",
    },
    href: "/games/mochitsuki",
    tags: [
      { en: "Rhythm", ja: "リズム" },
      { en: "Ever faster", ja: "どんどん速く" },
      { en: "Challenge a friend", ja: "友だちに挑戦" },
    ],
    title: { en: mochitsuki.en.name, ja: mochitsuki.ja.name },
  },
  {
    art: <EraserArt />,
    blurb: {
      en: "Bowling on two school desks pushed together. Design your own eraser, then flick it at ten standing ones.",
      ja: "机をくっつけて、消しゴムでボウリング。自分の消しゴムをつくって、10個の消しゴムをはじき倒す。",
    },
    href: "/games/keshibo",
    tags: [
      { en: "Pull & flick", ja: "引いてはじく" },
      { en: "Design an eraser", ja: "消しゴム工房" },
      { en: "Challenge a friend", ja: "友だちに挑戦" },
    ],
    title: { en: keshibo.en.name, ja: keshibo.ja.name },
  },
  {
    art: <GoldfishArt />,
    blurb: {
      en: "Festival goldfish scooping with a single paper poi. Dip it gently, lift fish into your bowl, and see how many you get before it tears.",
      ja: "ポイ一枚で、金魚すくい。そっと入れてお椀へ。破れるまでに、何匹すくえるか。",
    },
    href: "/games/kingyo",
    tags: [
      { en: "Dip & lift", ja: "入れる・すくう" },
      { en: "Rare goldfish", ja: "レア金魚" },
      { en: "Challenge a friend", ja: "友だちに挑戦" },
    ],
    title: { en: kingyo.en.name, ja: kingyo.ja.name },
  },
  {
    art: <CheeseArt />,
    blurb: {
      en: "Drag up to pull the cheese. Too fast and it snaps, too slow and it sets. The longer it gets, the further the camera pulls back, past Tokyo Tower and Mt Fuji and out towards the Moon.",
      ja: "上になぞってチーズを引っぱる。速すぎるとちぎれて、遅すぎると固まる。のびるほどカメラが引いて、東京タワー、富士山、そして月へ。",
    },
    href: "/games/cheese",
    tags: [
      { en: "Drag up", ja: "上になぞる" },
      { en: "Dish of the day", ja: "今日のお題" },
      { en: "Challenge a friend", ja: "友だちに挑戦" },
    ],
    title: { en: cheese.en.name, ja: cheese.ja.name },
  },
  {
    art: <ScaleArt />,
    blurb: {
      en: "One thing a day, from a ¥1 coin to a year of Japan's rubbish. Slide from 1 g to 100 million tonnes and weigh it in five tries, then see the real figure and its source.",
      ja: "1日ひとつ、1円玉から日本の1年分のごみまで。1gから1億トンのスライダーで、5回以内に重さを当てる。答え合わせで本当の重さと出典が見られる。",
    },
    href: "/games/tenbin",
    tags: [
      { en: "Slide & weigh", ja: "スライドして量る" },
      { en: "Daily puzzle", ja: "毎日のお題" },
      {
        en: `${items.length} sourced weights`,
        ja: `出典つき${items.length}品`,
      },
    ],
    title: { en: tenbin.en.name, ja: tenbin.ja.name },
  },
  {
    art: <KakigoriArt />,
    blurb: {
      en: "Hold to shave ice and pile it into a mountain. The taller it gets, the more it wobbles, so slide the glass to keep it standing and pour the syrup before it falls.",
      ja: "押すと氷が削れて、山に盛れる。高くなるほどぐらぐらするから、器を動かして立て直して、崩れる前にシロップをかける。",
    },
    href: "/games/kakigori",
    tags: [
      { en: "Hold & slide", ja: "押して動かす" },
      {
        en: `${syrupIds.length} syrups`,
        ja: `${syrupIds.length}つのシロップ`,
      },
      { en: "Challenge a friend", ja: "友だちに挑戦" },
    ],
    title: { en: kakigori.en.name, ja: kakigori.ja.name },
  },
  {
    art: <EyeballArt />,
    blurb: {
      en: "Ten puzzles and no ruler. Find the middle of a line, the centre of a circle, a right angle and more by eye, then see how many pixels or degrees you were off.",
      ja: "定規なしの10問。線の真ん中、円の中心、直角などを目だけで当てる。何pxか何度ずれたかが出る。",
    },
    href: "/games/mebunryo",
    tags: [
      { en: "Drag & aim", ja: "なぞって当てる" },
      { en: `${ROUNDS} kinds of puzzle`, ja: `${ROUNDS}種類の問題` },
      { en: "Same-puzzle challenge", ja: "同じ問題で挑戦" },
    ],
    title: { en: mebunryo.en.name, ja: mebunryo.ja.name },
  },
  {
    art: <KadouchiArt />,
    blurb: {
      en: "A festival shooting gallery. Hold to aim the cork rifle and let go to fire. Small prizes tip from a high hit, but the big ones only twist off the shelf when you hit a top corner.",
      ja: "お祭りの射的。押して狙って、離してコルクを撃つ。小さい景品は上に当てれば倒れるけど、大物は上の角に当てないと棚から落ちない。",
    },
    href: "/games/kadouchi",
    tags: [
      { en: "Hold & release", ja: "押して離す" },
      {
        en: `${prizeIds.length} prizes`,
        ja: `景品${prizeIds.length}種`,
      },
      { en: "Challenge a friend", ja: "友だちに挑戦" },
    ],
    title: { en: kadouchi.en.name, ja: kadouchi.ja.name },
  },
  {
    art: <ShakutoriArt />,
    blurb: {
      en: "A very long cat climbs a five-storey pagoda like an inchworm. Drag a paw to stretch, let go to grab, and hurry across walls and eaves before the paws tire and the cat falls all the way down.",
      ja: "とても長いねこが、尺取虫みたいに五重塔をのぼる。足をなぞってのばし、離してつかむ。壁や軒下で足が疲れる前に進まないと、下まで落ちる。",
    },
    href: "/games/shakutori",
    tags: [
      { en: "Drag & stretch", ja: "なぞってのばす" },
      {
        en: `${stages.length - 1} heights to reach`,
        ja: `${stages.length - 1}つの高さ`,
      },
      { en: "Challenge a friend", ja: "友だちに挑戦" },
    ],
    title: { en: shakutori.en.name, ja: shakutori.ja.name },
  },
];

const DESCRIPTION =
  "ブラウザですぐ遊べる、小さなゲーム。 Small games that play right in your browser.";

export const metadata: Metadata = {
  description: DESCRIPTION,
  title: "ゲーム · Games",
};

const Page = async () => {
  const incoming = await headers();

  return (
    <GamesIndex
      games={GAMES}
      hint={langFromHeader(incoming.get("accept-language"))}
    />
  );
};

export default Page;
