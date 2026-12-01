import { HELP_FAQ, HELP_FAQ_FA } from "@/lib/help-content";

export interface AssistantEntry {
  question: string;
  answer: string;
}

// Everything the existing Help/FAQ page already covers, plus the newer
// SmartContract v2 mechanics (stages, weekly window, direct bonus %, error
// meanings) that predate that page's last update - kept here rather than
// merged into HELP_FAQ so the Help page's own curated list stays untouched.
const EXTRA_EN: AssistantEntry[] = [
  {
    question: "What are the pool health stages?",
    answer:
      "The factory reports the current stage. Stages 1 to 4 route 15%, 10%, 5%, or 2.5% of the base top-up amount to the SDX reserve. The respective round point ceilings are 300, 200, 150, and 100.",
  },
  {
    question: "What is FlashRequired?",
    answer:
      "At stages 1-3, you get 2 top-ups between flashes (earning your balance down to zero). After that, chargeAccount reverts with FlashRequired until you flash. It's temporary and self-clearing - not the same as MaxReached, which means your balance is capped, not that you need to earn more first. Stage 4 has no such limit.",
  },
  {
    question: "What is the weekly $250 match?",
    answer:
      "The weekly pool receives 15% of the base amount of every registration. Each $250 matched on both legs earns one raw point, up to 8 for a $110 account, 1 for a $55 account, and 0 while an installment is owed. Three of every four raw points are eligible for payout across weeks.",
  },
  {
    question: "What is the direct referral bonus percentage?",
    answer:
      "A full $15 bonus on a $110 registration pays $10 in USDT and $5 worth of SDX. The full value counts toward the referrer’s earnings cap.",
  },
  {
    question: "Why does the pool never fully run out?",
    answer:
      "A geometric-decay payout floor: if the pool can't cover the full $3 point value, it pays 90% of whatever remains rather than 100%. Since it always pays a fraction of the remainder, mathematically the balance never hits exactly zero.",
  },
  {
    question: "What is the Referral Streak badge?",
    answer:
      "It counts consecutive rounds where you actually earned a direct bonus (someone registered or upgraded naming you as their direct sponsor), read straight from on-chain history via getUserRoundInfo. Tiers: Spark, Rising, Strong, Legendary.",
  },
  {
    question: "Where do I see the network's live stats?",
    answer: "The Network Pulse page (/pulse) shows big live numbers - total volume, this round's volume, users, points, the weekly pool - and has a fullscreen mode for presenting.",
  },
];

const EXTRA_FA: AssistantEntry[] = [
  {
    question: "مراحل سلامت استخر چیه؟",
    answer:
      "قرارداد اصلی مرحلهٔ فعلی را اعلام می‌کند. در مرحله‌های ۱ تا ۴، سهم ذخیرهٔ SDX از مبلغ پایهٔ شارژ به‌ترتیب ۱۵٪، ۱۰٪، ۵٪ و ۲٫۵٪ است. سقف امتیاز دوره به‌ترتیب ۳۰۰، ۲۰۰، ۱۵۰ و ۱۰۰ است.",
  },
  {
    question: "خطای نیاز به فلش یعنی چی؟",
    answer:
      "تو مراحل ۱ تا ۳، بین دو فلش (خالی‌شدن کامل موجودی) فقط ۲ بار می‌تونی شارژ حساب کنی. بعدش تا فلش نکنی، شارژ حساب با خطای «نیاز به فلش» برمی‌گرده. این موقتیه و خودش برطرف می‌شه - با «سقف رسیده» (MaxReached) فرق داره؛ اون یعنی موجودیت پره. مرحله‌ی ۴ این محدودیت رو نداره.",
  },
  {
    question: "استخر هفتگی ۲۵۰ دلاری چیه؟",
    answer:
      "۱۵٪ از مبلغ پایهٔ هر ثبت‌نام به استخر هفتگی می‌رود. هر ۲۵۰ دلار حجم تطبیق‌یافته در هر دو پا یک امتیاز خام دارد. سقف برای حساب ۱۱۰ دلاری ۸، برای حساب ۵۵ دلاری ۱ و تا زمان تسویهٔ قسط صفر است. از هر چهار امتیاز خام، سه امتیاز طبق چرخهٔ بین هفته‌ها مشمول پرداخت است.",
  },
  {
    question: "درصد پاداش مستقیم چقدره؟",
    answer:
      "پاداش کامل ثبت‌نام ۱۱۰ دلاری شامل ۱۰ تتر و معادل ۵ تتر SDX است. کل ارزش پاداش در سقف درآمد معرف حساب می‌شود.",
  },
  {
    question: "چرا استخر هیچ‌وقت کامل خالی نمی‌شه؟",
    answer:
      "یه مکانیزم کاهش هندسی: وقتی استخر نتونه کل ارزش ۳ دلاری هر امتیاز رو پوشش بده، به‌جای پرداخت کامل، فقط ۹۰٪ از باقی‌مانده رو پرداخت می‌کنه. چون همیشه فقط بخشی پرداخت می‌شه، از نظر ریاضی موجودی هیچ‌وقت دقیقاً صفر نمی‌شه.",
  },
  {
    question: "بج زنجیره‌ی معرفی چیه؟",
    answer:
      "تعداد راندهای پیاپی که واقعاً پاداش مستقیم گرفتی رو می‌شمره (یعنی کسی تو اون راند تو رو اسپانسر مستقیم خودش معرفی کرده)، مستقیم از تاریخچه‌ی زنجیره. سطح‌ها: جرقه، رو به رشد، قدرتمند، افسانه‌ای.",
  },
  {
    question: "آمار زنده‌ی شبکه رو کجا ببینم؟",
    answer: "صفحه‌ی «نبض شبکه» (/pulse) اعداد بزرگ و زنده (حجم کل، حجم این راند، کاربران، امتیاز، استخر هفتگی) رو نشون می‌ده و یه حالت تمام‌صفحه هم برای ارائه داره.",
  },
];

export function getAssistantKnowledge(locale: "en" | "fa"): AssistantEntry[] {
  return locale === "fa" ? [...HELP_FAQ_FA, ...EXTRA_FA] : [...HELP_FAQ, ...EXTRA_EN];
}
