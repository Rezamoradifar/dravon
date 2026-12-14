"use client";
import {useEffect,useRef,useState} from "react";
import Link from "next/link";
import {Menu,X,Globe2,Wallet,Layers3,FileCode2,Network,Radio,Plus,LayoutDashboard,LayoutGrid,BookOpen,ShoppingBag,Gamepad2,Shield,GraduationCap,Coins,ChevronDown,ChevronUp,ExternalLink} from "lucide-react";
import {useLanguage} from "@/contexts/language-context";
import {useMainBulkInfo} from "@/hooks/useMainBulkInfo";

function Brand(){
 return <a className="n-brand" dir="ltr" href="#top" aria-label="Smart Contract Platform">
  <svg width="44" height="44" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="4.3" aria-hidden="true">
   {[0,120,240].map(a=><path key={a} transform={`rotate(${a} 24 24)`} d="M12.5 26.4 12.5 16 A11.5 11.5 0 0 1 35.5 16 L35.5 21.3 L25.9 26.8" strokeLinecap="round"/>)}
  </svg>
  <span>Smart Contract<small>PLATFORM</small></span></a>
}
function Sculpture(){
 return <div className="n-art" aria-hidden="true">
   <svg viewBox="0 0 640 640" fill="none">
    <g transform="rotate(-27 320 320)" stroke="#fff">
    <ellipse cx="320" cy="320" rx="377" ry="151" opacity=".21" strokeWidth=".7"/>
    <ellipse cx="320" cy="320" rx="367" ry="183" opacity=".38" strokeWidth="1.2" strokeDasharray="1 9"/>
    <ellipse cx="320" cy="320" rx="322" ry="287" strokeDasharray="1 13" opacity=".35"/>
    <circle cx="7" cy="236" r="3" fill="white"/><circle cx="630" cy="234" r="3" fill="white"/>
    </g>
    {[[96,114,1.1],[604,390,.61],[460,577,.58],[603,77,.61],[28,436,.7],[145,541,.6]].map(([x,y,f],i)=><path key={i} transform={`translate(${x} ${y}) scale(${f})`} d="M0 -12Q1 -1 11 0Q1 1 0 12Q-1 1 -11 0Q-1 -1 0 -12Z" fill="#eee"/>)}
   </svg>
   <div/>
 </div>
}
function Shot({id}:{id:string}){
 return <span aria-hidden="true" className="n-shot" style={{backgroundImage:`url("/scn-noir-v2/${id}.webp")`}}/>
}
function Chain() {
  return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="currentColor"><path d="m12 0 7.4 7.4-2.7 2.7L12 5.4 7.3 10.1 4.6 7.4ZM0 12l2.8-2.8L5.6 12l-2.8 2.8Zm9 0 3-3 3 3-3 3zm9.4 0 2.8-2.8L24 12l-2.8 2.8Zm-6.4 12-7.4-7.4 2.7-2.7 4.7 4.7 4.7-4.7 2.7 2.7Z"/></svg>;
}

export function BlackLanding(){
  const {locale,setLocale}=useLanguage();
  const fa=locale==="fa";
  const l=(en:string,ir:string)=>fa?ir:en;
  const {info}=useMainBulkInfo(0);
  const count=info?.userCount?.toLocaleString(fa?"fa-IR":"en-US");
  const [menu,setMenu]=useState(false);
  const [step,setStep]=useState(0);
  const [filter,setFilter]=useState(0);
  const menuButton=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    if(!menu)return;
    const escape=(e:KeyboardEvent)=>{if(e.key==="Escape"){setMenu(false);menuButton.current?.focus();}};
    const outside=(e:Event)=>{if(!(e.target as Element)?.closest(".n-header"))setMenu(false);};
    document.addEventListener("keydown",escape);
    document.addEventListener("pointerdown",outside);
    return ()=>{document.removeEventListener("keydown",escape);document.removeEventListener("pointerdown",outside);};
  },[menu]);
  const steps=[
    {Icon:Wallet,t:l("Connect a wallet","اتصال کیف پول"),d:l("In the dashboard, choose your wallet and check that it’s on BNB Smart Chain. Confirm the connection in your wallet.","در داشبورد کیف پول خود را انتخاب کنید. شبکه را روی BNB Smart Chain بگذارید و اتصال را در کیف پول تأیید کنید."), href:"/dashboard",cta:l("Open dashboard","ورود به داشبورد")},
    {Icon:Layers3,t:l("Review a package","بررسی بسته"),d:l("Compare the three registration tiers. Review the total shown for the selected tier before continuing.","سه سطح عضویت را مقایسه کنید. پیش از ادامه، مبلغ نهایی بستهٔ انتخاب‌شده را بخوانید."),href:"/register",cta:l("View registration","مشاهدهٔ ثبت‌نام")},
    {Icon:FileCode2,t:l("Check the transaction","بررسی تراکنش"),d:l("Read the contract address, spending limit and network fee in your wallet. Reject the request if any detail looks unfamiliar.","نشانی قرارداد، سقف مجوز برداشت و کارمزد شبکه را در کیف پول بررسی کنید. اگر موردی ناآشناست، درخواست را رد کنید."),href:"/help",cta:l("Read the guide","مطالعهٔ راهنما")},
    {Icon:Radio,t:l("Track a round","پیگیری دوره"),d:l("Open Network Pulse to see the current round. Use your transaction history to check activity for your own address.","در بخش نبض شبکه، وضعیت دورهٔ جاری را ببینید. فعالیت نشانی خود را در تاریخچهٔ تراکنش‌ها بررسی کنید."),href:"/pulse",cta:l("View Network Pulse","مشاهدهٔ نبض شبکه")},
    {Icon:Network,t:l("Explore your network","مشاهدهٔ شبکه"),d:l("Open the genealogy view to follow referral links. Select a member to explore the next branch.","در نمای درختی، ارتباط اعضا را دنبال کنید. برای دیدن شاخهٔ بعدی یکی از اعضا را انتخاب کنید."),href:"/genealogy",cta:l("Explore genealogy","مشاهدهٔ درخت شبکه")}
  ];
  const nav=[["products",l("Products","محصولات")],["network",l("Network","شبکه")],["in-action",l("Getting started","راهنمای شروع")],["faq",l("FAQ","پرسش‌ها")]];
  const catalog=[
    {art:"sdx",Icon:Coins,name:l("Syndx (SDX)","سیندکس (SDX)"),href:"/sdx",label:l("Token","توکن"),
     text:l("Check the USDT reserve, circulating supply and redemption value of SDX.","ذخیرهٔ تتر، تعداد توکن‌های در گردش و ارزش بازخرید SDX را بررسی کنید."),
     action:l("View SDX","مشاهدهٔ SDX"),extra:"https://syndx-sdx.rezamoradifar.chatgpt.site/",more:l("Syndx site","سایت سیندکس")},
    {art:"vpn",Icon:Shield,name:"NodeShield VPN",href:"/products/vpn",soon:true,
     text:l("A WireGuard VPN with a separate configuration for each device. Review the planned monthly service.","سرویس ماهانهٔ مبتنی بر WireGuard با تنظیمات جداگانه برای هر دستگاه. مشخصات سرویس را پیش از عرضه بخوانید."),
     action:l("View VPN details","معرفی سرویس"),extra:"https://t.me/NodeShieldVPN_bot",more:l("Telegram bot","ربات تلگرام")},
    {art:"guide",Icon:BookOpen,name:l("Prompt Writing Guide","راهنمای پرامپت‌نویسی"),href:"/products/prompt-guide",label:l("Free PDF","PDF رایگان"),
     text:l("Learn how to give an AI a role, refine a prompt and test the results with practical examples.","با مثال‌های عملی، تعیین نقش برای هوش مصنوعی، اصلاح پرامپت و ارزیابی نتیجه را یاد بگیرید."),
     action:l("Get the guide","دریافت راهنما")},
    {art:"gift",Icon:ShoppingBag,name:l("Digital Gift Cards","گیفت‌کارت دیجیتال"),href:"/products/giftcards",soon:true,
     text:l("Browse planned options for game credit, streaming subscriptions and app stores. Orders haven’t opened yet.","اعتبار بازی، اشتراک سرویس‌های پخش و کارت فروشگاه‌های اپلیکیشن را ببینید. سفارش هنوز فعال نشده است."),
     action:l("Preview gift cards","معرفی گیفت‌کارت‌ها")},
    {art:"play",Icon:Gamepad2,name:l("Game Center","مرکز بازی"),href:"/games",label:l("Backgammon","تخته‌نرد"),
     text:l("Play backgammon for free against the computer or a friend on one device. The separate onchain mode uses real funds.","رایگان با کامپیوتر یا دوستی روی همین دستگاه تخته‌نرد بازی کنید. حالت جداگانهٔ روی شبکه با پول واقعی است."),
     action:l("Open games","ورود به بازی‌ها")},
    {art:"learn",Icon:GraduationCap,name:l("Learning Center","مرکز آموزش"),href:"/learn",label:l("Simulations","شبیه‌ساز"),
     text:l("Try a flash loan or explore how a liquidity pool sets prices in a simulation with no real transactions.","در محیط شبیه‌سازی، وام آنی را امتحان کنید و ببینید استخر نقدینگی چطور قیمت را تعیین می‌کند. تراکنش واقعی انجام نمی‌شود."),
     action:l("Browse lessons","فهرست آموزش‌ها")}
  ];
  const visible=catalog.filter(p=>filter===0||(filter===2)===Boolean(p.soon));
  const tools=[
   {art:"pulse",name:l("Rounds & pool health","دوره‌ها و وضعیت استخر"),text:l("See the current round and coverage in the dashboard. Compare previous rounds or follow the weekly fund.","دورهٔ جاری و میزان پوشش استخر را در داشبورد ببینید. دوره‌های قبل را مقایسه کنید یا وضعیت صندوق هفتگی را دنبال کنید."),
    links:[["/dashboard",l("Dashboard","داشبورد")],["/weekly",l("Weekly fund","صندوق هفتگی")],["/history",l("Round history","سوابق دوره‌ها")]]},
   {art:"network",name:l("Network activity","فعالیت شبکه"),text:l("Follow recent activity in Network Pulse. Open the referral tree to see how each branch connects to the next.","رویدادهای تازه را در نبض شبکه دنبال کنید. برای بررسی ارتباط اعضا و شاخه‌ها، درخت معرفی را باز کنید."),
    links:[["/pulse",l("Network Pulse","نبض شبکه")],["/genealogy",l("Referral tree","درخت معرفی")],["/statistics",l("Statistics","آمار شبکه")]]}
  ];
  const faq=[
   [l("What can I do without connecting a wallet?","بدون اتصال کیف پول چه کارهایی می‌توانم انجام دهم؟"),l("Read the prompt guide, use the learning simulations or play a free local game of backgammon. Connect a wallet when you want to view your account or interact with the contract.","مطالعهٔ راهنمای پرامپت، شبیه‌سازهای آموزشی و بازی رایگان تخته‌نرد روی دستگاه به کیف پول نیاز ندارند. برای مشاهدهٔ حساب یا ارتباط با قرارداد، کیف پول متصل کنید.")],
   [l("Which network do I need?","از کدام شبکه استفاده کنم؟"),l("The platform’s contracts run on BNB Smart Chain. Check the network and transaction details in your wallet before confirming.","قراردادهای پلتفرم روی BNB Smart Chain اجرا می‌شوند. پیش از تأیید، شبکه و جزئیات تراکنش را در کیف پول خود بخوانید.")],
   [l("Can I order a VPN or a gift card?","خرید VPN یا گیفت‌کارت امکان‌پذیر است؟"),l("Both products are marked Coming soon. Their pages describe the services. Checkout is currently unavailable.","هر دو محصول با برچسب «به‌زودی» مشخص شده‌اند. صفحهٔ معرفی آن‌ها باز است و امکان خرید هنوز فعال نشده است.")],
   [l("Where do I practice without spending funds?","کجا می‌توانم بدون هزینه تمرین کنم؟"),l("Use the Learning Center for simulations. Swap and onchain game modes use real funds. Always check the amount and fees in your wallet before signing.","برای تمرین از شبیه‌سازهای مرکز آموزش استفاده کنید. تبدیل ارز و حالت بلاک‌چینی بازی با دارایی واقعی انجام می‌شوند. پیش از امضا مبلغ و کارمزد را بررسی کنید.")]
  ];
  const active=steps[step];
  return <div className="noir" id="top" lang={fa?"fa":"en"} dir={fa?"rtl":"ltr"}>
    <header className="n-header"><div className="n-wrap n-head" onClick={e=>{if((e.target as Element).closest("a"))setMenu(false)}}>
      <Brand/>
      <nav id="n-menu" className={"n-nav"+(menu?" is-open":"")} aria-label={l("Main menu","فهرست اصلی")}>{nav.map(([id,text])=><a key={id} href={"#"+id}>{text}</a>)}</nav>
      <div className="n-controls">
        <button type="button" className="n-lang" aria-label={l("Switch to Persian","تغییر زبان به انگلیسی")} onClick={()=>{setLocale(fa?"en":"fa");setMenu(false)}}><Globe2 size={17}/>{l("FA","EN")}</button>
        <Link prefetch={false} href="/dashboard" className="n-btn n-launch">{l("Open app","ورود")}</Link>
        <button type="button" ref={menuButton} className="n-menu" onClick={()=>setMenu(!menu)} aria-label={menu?l("Close menu","بستن منو"):l("Open menu","باز کردن منو")} aria-expanded={menu} aria-controls="n-menu">{menu?<X/>:<Menu/>}</button>
      </div>
    </div></header>
    <main>
     <section className="n-hero n-wrap" aria-labelledby="n-title">
      <div className="n-copy">
       <div className="n-chain" dir="ltr"><Chain/>BNB Smart Chain</div>
       <h1 id="n-title">{l("Your onchain","میز کار شما")}<br/><span>{l("workspace.","روی بلاک‌چین")}</span></h1>
       <p>{l("Track contract rounds, explore your network and access digital products on BNB Smart Chain.","دوره‌های قرارداد را پیگیری کنید، شبکهٔ خود را ببینید و به محصولات دیجیتال روی بی‌ان‌بی اسمارت چین دسترسی داشته باشید.")}</p>
       <div className="n-actions"><Link href="/dashboard" prefetch={false} className="n-btn n-white"><LayoutDashboard/>{l("Open dashboard","داشبورد")}</Link><a className="n-btn" href="#products"><LayoutGrid/>{l("Explore products","مشاهدهٔ محصولات")}</a></div>
      </div>
      <Sculpture/>
     </section>
     <section id="products" className="n-wrap n-section">
      <div className="n-heading"><h2>{l("Products","محصولات")}</h2>
       <div className="n-filters" role="group" aria-label={l("Availability","وضعیت عرضه")}>{[l("All","همه"),l("Available","فعال"),l("Coming soon","به‌زودی")].map((t,i)=><button type="button" aria-pressed={i===filter} aria-controls="n-list" key={t} onClick={()=>setFilter(i)}>{t}</button>)}</div>
      </div>
      <div className="n-products" id="n-list" aria-live="polite">
       {visible.map(({art,Icon,name,href,soon,label,text,action,extra,more})=><article key={art}>
         <Link prefetch={false} className="n-studio" href={href} aria-label={[name,soon?l("Coming soon","به‌زودی"):label].join(" · ")}><Shot id={art}/><span className={"n-tag"+(soon?" n-soon":"")}><Icon size={15}/>{soon?l("Coming soon","به‌زودی"):label}</span></Link>
         <div className="n-detail"><h3 dir="auto">{name}</h3><p>{text}</p>
         <div className="n-links"><Link prefetch={false} href={href}>{action}</Link>{extra&&<a href={extra} target="_blank" rel="noopener noreferrer">{more}<ExternalLink size={14}/></a>}</div></div>
       </article>)}
      </div>
      <div className="n-center"><Link prefetch={false} href="/products" className="n-btn"><LayoutGrid/>{l("Full product directory","فهرست کامل محصولات")}</Link></div>
     </section>
     <section className="n-wrap n-section" id="network">
      <div className="n-heading"><h2>{l("Network tools","ابزارهای شبکه")}</h2>{count&&<span className="n-count">{count} {l("registered members","عضو ثبت‌شده")}</span>}</div>
      <div className="n-tools">{tools.map(({art,name,text,links})=><article key={art}><div className="n-plate"><Shot id={art}/></div>
       <h3>{name}</h3><p>{text}</p><div className="n-links">{links.map(([href,t])=><Link key={href} prefetch={false} href={href}>{t}</Link>)}</div>
      </article>)}</div>
     </section>
     <section className="n-wrap n-section" id="in-action">
      <div className="n-heading"><h2>{l("Getting started","راهنمای شروع")}</h2><Link href="/help" prefetch={false} className="n-more"><BookOpen size={18}/>{l("Help center","مرکز راهنما")}</Link></div>
      <div className="n-tour"><div className="n-tabs" role="group" aria-label={l("Steps","مراحل")}>{steps.map(({t},i)=><button key={i} type="button" aria-pressed={i===step} aria-controls="n-example" onClick={()=>setStep(i)}><span>0{i+1}</span><b>{t}</b></button>)}</div>
       <div id="n-example" className="n-example">
         <div aria-live="polite"><active.Icon size={40} strokeWidth={1.4}/><h3>{active.t}</h3><p>{active.d}</p></div>
         <div className="n-step-foot"><Link href={active.href} prefetch={false} className="n-btn n-white">{active.cta}</Link>
         <button type="button" onClick={()=>setStep((step+1)%steps.length)}>{step===4?l("Restart","از ابتدا"):l("Next step","بعدی")}{step===4?<ChevronUp/>:<ChevronDown/>}</button></div>
       </div>
      </div>
     </section>
     <section id="faq" className="n-wrap n-section n-faq"><h2>{l("FAQ","پرسش‌های متداول")}</h2>
       <div>{faq.map(([q,a])=><details key={q}><summary>{q}<Plus size={20}/></summary><p>{a}</p></details>)}</div>
     </section>
    </main>
    <footer><div className="n-wrap">
      <div className="n-end"><Brand/>{[
       [l("Account","حساب کاربری"),["/user",l("Profile","پروفایل")],["/register",l("Registration","ثبت‌نام")],["/charge",l("Top up","شارژ")],["/swap",l("Swap","تبدیل ارز")]],
       [l("Learn","آموزش"),["/learn/wallet-security",l("Wallet security","امنیت کیف پول")],["/learn/smart-contracts",l("Smart contracts","قراردادهای هوشمند")],["/learn/flash-loans",l("Flash loans","وام آنی")],["/learn/arbitrage",l("Arbitrage","آربیتراژ")]],
       [l("Resources","منابع"),["/products",l("All products","همهٔ محصولات")],["/news",l("News","اخبار")],["/help",l("Help center","راهنما")]]
      ].map(([heading,...items])=><div key={String(heading)}><strong>{heading}</strong>{items.map(([href,t])=><Link key={href} prefetch={false} href={href}>{t}</Link>)}</div>)}</div>
      <div className="n-fine"><span dir="ltr">© {new Date().getFullYear()} Smart Contract Platform</span><span>{l("Onchain actions can involve real funds. Review each request before signing.","عملیات روی شبکه ممکن است با دارایی واقعی انجام شود. هر درخواست را پیش از امضا بررسی کنید.")}</span></div>
    </div></footer>
  </div>
}
