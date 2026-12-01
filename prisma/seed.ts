import { config } from "dotenv";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

config({ path: [".env.local", ".env"], quiet: true });

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const COURSES = [
  {
    slug: "excel-basics",
    title: "Excel Basics for Everyday Work",
    description: "Formulas, tables and charts that turn a messy spreadsheet into something you can actually use at work.",
    thumbnail: "/blog/cover-microtasks.svg",
    tags: ["productivity", "career", "beginners"],
    order: 1,
    mdxContent: `# Excel Basics for Everyday Work

Most people use Excel like a notepad. This course turns it into a tool: clean tables, reliable formulas and charts that answer a question.

<!-- preview-end -->

## What you will learn

- Structure a sheet so formulas keep working when rows move
- Use SUMIFS, XLOOKUP and IF without memorising syntax
- Build a one-page dashboard a manager can read in ten seconds
- Catch errors before they reach a client

## Who it is for

Anyone who touches a spreadsheet weekly: operations, sales, finance, freelancing. No prior formula knowledge required.

## The first win

By the end of the first lesson you will rebuild a messy sales sheet into a clean table with one formula that totals by month. That single habit saves hours every month.`,
  },
  {
    slug: "freelancing-101",
    title: "Freelancing 101: Your First Client",
    description: "Pick one service, build three samples, and land a first paid client without spending money on ads.",
    thumbnail: "/blog/cover-freelancing.svg",
    tags: ["freelancing", "career", "beginners"],
    order: 2,
    mdxContent: `# Freelancing 101: Your First Client

The first client is not a marketing problem. It is a clarity problem. This course helps you choose one service and prove it with real samples.

<!-- preview-end -->

## What you will learn

- Write a one-sentence positioning statement
- Build three samples that look like real client work
- Send specific outreach that gets replies
- Price the first job without underselling yourself

## The plan

1. Pick one checkable service.
2. Build three samples this week.
3. Send ten specific messages a week.
4. Deliver two small jobs and collect testimonials.

## What you do not need

A logo, a company registration, paid ads or a website. You need a skill someone can see and a way to reach ten people.`,
  },
  {
    slug: "spoken-english",
    title: "Spoken English for Professionals",
    description: "Speak clearly in meetings and client calls: structure, pronunciation and the phrases that buy you time.",
    thumbnail: "/blog/cover-marketing.svg",
    tags: ["language", "career", "beginners"],
    order: 3,
    mdxContent: `# Spoken English for Professionals

Fluency is not an accent. It is the ability to be understood under pressure. This course focuses on the situations that actually matter at work.

<!-- preview-end -->

## What you will learn

- Open a call and set an agenda in three sentences
- Ask for clarification without losing confidence
- Structure an answer: point, reason, example
- Handle a client who speaks too fast

## Practice that works

Record a ninety-second answer to one interview question every day. Listen once for clarity, once for filler words, once for pace. Repeat the same answer for a week before moving on.

## The goal

Not perfection. Predictability. You want the same clear structure every time the pressure rises.`,
  },
  {
    slug: "web-dev-starter",
    title: "Web Development Starter: HTML & CSS",
    description: "Build and deploy a responsive one-page site from scratch, with no framework and no prior experience.",
    thumbnail: "/blog/cover-design.svg",
    tags: ["development", "career", "beginners"],
    order: 4,
    mdxContent: `# Web Development Starter: HTML & CSS

You do not need a framework to build your first site. You need semantic HTML, a small amount of CSS and one deploy.

<!-- preview-end -->

## What you will learn

- Structure a page with headings, sections and links
- Use flexbox and grid without guessing
- Make the layout work on a phone first
- Deploy to a free static host

## The project

A one-page site for a fictional local business: hero, three services, testimonials and a contact section. You will write every line yourself.

## Why start here

Frameworks change. The box model does not. Once layout makes sense, React and Next.js become tools instead of magic.`,
  },
  {
    slug: "canva-design",
    title: "Graphic Design with Canva",
    description: "Layout, hierarchy and colour for social posts that look intentional instead of templated.",
    thumbnail: "/blog/cover-design.svg",
    tags: ["design", "canva", "beginners"],
    order: 5,
    mdxContent: `# Graphic Design with Canva

Canva makes it easy to produce something. This course makes it easy to produce something good.

<!-- preview-end -->

## What you will learn

- Build a simple brand kit: two fonts, four colours, one grid
- Use alignment and whitespace instead of decoration
- Design for thumb size, not desktop size
- Create a five-post series that looks like one campaign

## The exercise

Redesign three posts from a local brand you follow. Keep the message, change the hierarchy. Compare the before and after at phone size.

## The rule

If you cannot explain why an element is there, remove it.`,
  },
  {
    slug: "digital-marketing",
    title: "Digital Marketing Fundamentals",
    description: "Search, social, email and paid: what each channel is for, and the one metric worth watching per campaign.",
    thumbnail: "/blog/cover-marketing.svg",
    tags: ["marketing", "career", "affiliate"],
    order: 6,
    mdxContent: `# Digital Marketing Fundamentals

Digital marketing is a set of channels with one job: get the right person to take a useful action. This course teaches the channels without the jargon.

<!-- preview-end -->

## What you will learn

- Match a channel to an intent
- Write a landing page that keeps its promise
- Choose one metric per campaign
- Read a basic funnel and find the leak

## The first project

Pick a small business you understand. Write its customer, its promise and a single landing page. Then measure what happened and write a one-page review.

## The skill behind the skill

Every channel rewards understanding a person well enough to write something they recognise. Tools change. Listening does not.`,
  },
  {
    slug: "content-writing",
    title: "Content Writing That Ranks",
    description: "Research, structure and edit articles that answer a real question and earn search traffic over time.",
    thumbnail: "/blog/cover-affiliate.svg",
    tags: ["writing", "marketing", "beginners"],
    order: 7,
    mdxContent: `# Content Writing That Ranks

Search rewards pages that answer a question better than the alternatives. This course is a repeatable process for doing that.

<!-- preview-end -->

## What you will learn

- Find the real question behind a keyword
- Outline before you draft
- Write introductions that earn the next line
- Edit for clarity, not word count

## The process

1. Read the top five results and list what they miss.
2. Write the outline as questions.
3. Draft one section at a time.
4. Cut every sentence that does not move the reader.

## The test

Would a busy person forward this to a colleague? If not, it is not finished.`,
  },
  {
    slug: "online-safety",
    title: "Online Safety & Avoiding Scams",
    description: "Spot payment scams, phishing and recruitment traps before they cost you money or an account.",
    thumbnail: "/blog/cover-microtasks.svg",
    tags: ["security", "beginners", "freelancing"],
    order: 8,
    mdxContent: `# Online Safety & Avoiding Scams

Most scams are not clever. They are fast, and they rely on you being busy. This course slows the moment down.

<!-- preview-end -->

## What you will learn

- Recognise pay-to-earn and recruitment traps
- Check a payment request before sending anything
- Secure an account with a password manager and 2FA
- Recover calmly after a mistake

## The rules

- Real work pays you. You do not pay to work.
- No legitimate employer asks for your PIN or OTP.
- If a deal requires urgency and secrecy, it is a scam.

## The habit

Before any payment, stop for ten minutes and ask one other person. Scams rely on speed. You are allowed to be slow.`,
  },
];


/**
 * Courses that ship a member-only download (Google Drive folder or file).
 * The download link is never rendered on the public site — only inside the
 * member course player for active accounts.
 */
const MEMBER_COURSES = [
  {
    slug: "photoshop",
    title: "Photoshop for Real Client Work",
    description:
      "Layers, masks, retouching and exports that survive a client review — built around real freelance jobs instead of a tour of every menu.",
    thumbnail: "/courses/photoshop.svg",
    tags: ["design", "photoshop", "freelancing"],
    order: 9,
    downloadUrl: "https://drive.google.com/drive/folders/18m82NNRlX-NuYwjBF0u7n5ZVAa4C0eAR",
    mdxContent: `# Photoshop for Real Client Work

Most Photoshop tutorials teach the toolbar. Clients do not pay for the toolbar. They pay for a clean product photo, a poster that prints correctly, or a portrait that looks like the person.

<!-- preview-end -->

## What you will learn

- A non-destructive workflow: smart objects, adjustment layers, layer masks
- Cleaning up product photos without making them look plastic
- Retouching skin while keeping texture and pores
- Exporting for web, print and social without colour surprises
- Pricing a job so revisions do not eat your margin

## Start with the layer stack, not the filters

Every job in this course is built the same way. Put the original on the bottom, locked. Do the cutout on a duplicate. Use a mask instead of the eraser. Add colour and light as adjustment layers above the cutout so you can turn them down later.

That single rule prevents the most common beginner disaster: a client asks for a warmer version, and you have already flattened the file.

## Retouching that still looks human

Healing brush for temporary marks, clone stamp for texture, frequency separation only when the client asks for a polished catalogue look. Keep the eyes sharp and leave the skin's grain alone. If the face looks airbrushed at 100 percent zoom, it will look like a mask on a phone screen.

## Export settings that do not come back

For web, export sRGB at the size the client asked for and check the file size. For print, ask for the profile the printer wants before you start. For social, export a separate square crop rather than letting the platform guess.

Name the files so the client can find them: client-project-version-size.jpg. They will remember that more than any brush trick.

## The business side

Quote per deliverable, not per hour, once you know how long the work takes. Include two revision rounds in writing. Charge for extra rounds. Send a low-resolution proof before the full file. These are boring sentences that protect the work.

## Your first project

Pick one product from your own room, shoot it on a plain sheet, and take it from raw photo to a web-ready image in under an hour. That image is your portfolio piece and your first paid job template.`,
  },
  {
    slug: "ecommerce-business",
    title: "Build an Ecommerce Business from Pakistan",
    description:
      "Pick a product, source it, price it and ship it — a store plan that accounts for Pakistani payment gateways, couriers and cash-on-delivery reality.",
    thumbnail: "/courses/ecommerce-business.svg",
    tags: ["ecommerce", "business", "pakistan"],
    order: 10,
    downloadUrl: "https://drive.google.com/drive/folders/1EuvIg7lJQDYzbPhrpmWH0pWcAnkhPM2t",
    mdxContent: `# Build an Ecommerce Business from Pakistan

An online store is not a website. It is a supply chain with a checkout bolted on. This course starts with the part most people skip: what you sell, who pays for it, and how it reaches them.

<!-- preview-end -->

## What you will learn

- Choosing a product you can actually source and ship
- Calculating a real landed cost, including returns and courier fees
- Setting up payments that work for Pakistani buyers
- Writing product pages that answer the questions before they are asked
- Spending your first ad budget without guessing

## Pick the product before the platform

Shopify, WooCommerce and Instagram shops all work. None of them fix a bad product. Start with three candidates, then check landed cost, weight, fragility, and whether you can restock within two weeks. If a supplier cannot answer a simple question in a day, they will not answer a customer complaint either.

## The maths that decides everything

Selling price minus product cost, courier, packaging, payment fees and expected returns is your contribution margin. If that number is under 25 percent of the selling price, ads will eat the business. Write the calculation on paper before you buy stock.

## Payments and delivery

Cash on delivery is still the default in most of Pakistan. Build the return rate into your price. Offer bank transfer and a wallet option for repeat buyers. Confirm every COD order by phone or WhatsApp before dispatch; it is the cheapest fraud filter you have.

## Product pages that sell

Six photos, a short video if you can, a clear size or quantity guide, delivery time, return policy and one honest paragraph about who it is for. Put the price and the buy button above the fold on mobile. Most of your traffic will never scroll.

## Your first 30 days

Launch with one product, ten units, and a plan to sell them to people you can reach without ads. Once you know the real return rate and the real delivery time, spend the first ad budget. The store is the easy part. The data is the business.`,
  },
  {
    slug: "google-ads",
    title: "Google Ads That Don't Burn Budget",
    description:
      "Search campaigns, match types, negatives and landing pages that turn a small PKR budget into measurable orders instead of expensive clicks.",
    thumbnail: "/courses/google-ads.svg",
    tags: ["marketing", "google-ads", "freelancing"],
    order: 11,
    downloadUrl: "https://drive.google.com/drive/folders/1RbPVp5snll23XgknMS2ZSFnELIHn_Ykp",
    mdxContent: `# Google Ads That Don't Burn Budget

Google will happily spend your money on people who will never buy. The job is not to run ads. The job is to decide, in advance, which searches deserve your budget.

<!-- preview-end -->

## What you will learn

- Structuring a search campaign around intent, not around your product list
- Match types and negative keywords without guesswork
- Writing ads that qualify the click instead of chasing it
- Landing pages that match the search term
- Reading the four numbers that decide whether to scale or stop

## Intent beats volume

A search for "buy office chair Karachi" is worth ten times a search for "office chair ideas". Build campaigns around buying intent first, research intent second, and leave broad awareness to display or social. If you cannot name the exact phrase you are bidding on, you are not ready to spend.

## Structure that stays readable

One campaign per product category. One ad group per cluster of close phrases. Three responsive ads, two sitelinks, and a negative list you add to every week. Keep the account small enough that you can explain every rupee.

## The ad is a filter

Say the price range, the city, the delivery time, or the thing you do not do. "Same-day delivery in Lahore" attracts buyers and repels people in Karachi who would waste the click. A slightly lower click-through rate with a higher conversion rate is a better ad.

## Landing pages

The page must repeat the promise of the ad in the first line, show the price or a clear range, and make the next step obvious. Every extra form field costs conversions. Test one change at a time, and give it enough clicks to mean something.

## When to stop

If cost per acquisition is above your contribution margin for two weeks with clean tracking, stop and fix the offer or the page. More budget does not fix a broken funnel. This course shows the exact report to check each Monday.`,
  },
  {
    slug: "amazon-business-pakistan",
    title: "Amazon Business from Pakistan",
    description:
      "What actually works for Pakistani sellers: account setup, sourcing, FBA versus FBM, and the paperwork that gets your money out in USD.",
    thumbnail: "/courses/amazon-business-pakistan.svg",
    tags: ["ecommerce", "amazon", "pakistan"],
    order: 12,
    downloadUrl: "https://drive.google.com/drive/folders/16aoSyADk452Op14eD7HAf_-L0_EGfUYD",
    mdxContent: `# Amazon Business from Pakistan

Selling on Amazon from Pakistan is possible. It is also full of people selling courses about it who have never shipped a unit. This course deals with the boring parts: entity, bank, supplier, freight, and the maths.

<!-- preview-end -->

## What you will learn

- The seller models available to a Pakistan-based operator
- What you need before you open a seller account
- Sourcing and quality checks that avoid dead stock
- FBA versus FBM, and when each one makes sense
- Getting paid, and keeping records for tax

## Choose the model first

Private label, wholesale, and retail arbitrage need different capital and different risk. Arbitrage is fast but hard to scale from abroad. Wholesale needs brand approval. Private label needs a product decision and a supplier relationship. Pick one, write the numbers, then register.

## Before the account

You need a business identity, a bank account that can receive international payments, a way to verify your address, and a product idea that survives a landed-cost calculation. Do not pay for a course before you have those four things.

## FBA or FBM

FBA gets the Prime badge and faster delivery, but ties up cash in inventory and storage fees. FBM keeps control and cash, but you own the delivery promise. Start with a small FBA test if the product is light and sells fast; stay FBM for heavy or slow items.

## The money

Payouts arrive in USD and convert on the way to Pakistan. Track the exchange rate, the platform fee, the referral fee, and the fulfilment fee per unit. A product that looks profitable at the sticker price can lose money on a return.

## A realistic first 90 days

One product, one supplier, one test batch, one listing with six good photos and a video. Measure conversion before you reorder. The sellers who last are the ones who treat the first product as a test, not a bet.`,
  },
  {
    slug: "aspnet-mvc",
    title: "ASP.NET MVC for Web Developers",
    description:
      "Controllers, Razor views, EF Core and authentication — build and deploy a working ASP.NET MVC application from an empty folder.",
    thumbnail: "/courses/aspnet-mvc.svg",
    tags: ["development", "aspnet", "career"],
    order: 13,
    downloadUrl: "https://drive.google.com/drive/folders/1l-rW9jEkJwfVwHCgCAfkoVTXrv7p3cnB",
    mdxContent: `# ASP.NET MVC for Web Developers

MVC is still the backbone of a huge amount of enterprise work in Pakistan and abroad. Learning it properly means understanding the request pipeline, not memorising scaffolding commands.

<!-- preview-end -->

## What you will learn

- How a request travels through routing, controllers and views
- Razor syntax and layout pages worth maintaining
- Entity Framework Core models, migrations and queries
- Authentication and role-based authorisation
- Configuration, logging and deployment to a Linux host

## The request pipeline

A URL hits routing, routing picks a controller and action, the action builds a model, the view renders it. Once that sentence is real to you, most MVC bugs become obvious. Draw it once on paper.

## Controllers stay thin

Validation, database access and business rules do not belong in a controller action. Put queries behind a service or repository, keep actions to a few lines, and return the right status code. Thin controllers are easier to test and easier to hand over.

## Razor without regret

Use a layout for the shell, partials for repeated blocks, and tag helpers for links and forms. Keep logic out of views. If a view needs a decision, compute it in the model or view model first.

## Data and identity

EF Core migrations are your schema history; never edit a production table by hand. Use ASP.NET Identity for passwords and roles, and never store a password yourself. Add authorisation attributes at the controller level and test with a non-admin account.

## Ship it

Publish to a Linux host behind nginx, set the connection string through environment variables, enable HTTPS, and turn on logging before the first user arrives. Deployment is part of the course, not an afterthought.`,
  },
  {
    slug: "shopify-dropshipping",
    title: "Shopify Dropshipping, Honestly",
    description:
      "Store setup, supplier checks, margins and ad maths — including the parts most dropshipping courses leave out: refunds, delays and cash flow.",
    thumbnail: "/courses/shopify-dropshipping.svg",
    tags: ["ecommerce", "shopify", "business"],
    order: 14,
    downloadUrl: "https://drive.google.com/drive/folders/1VTEDMgdo4Pvlt2UJh-Nt8_wrbtaRlICw",
    mdxContent: `# Shopify Dropshipping, Honestly

Dropshipping is a logistics model, not a money printer. It works when the product is good, the supplier is reliable, and the margin survives refunds and ads. This course is built around those three conditions.

<!-- preview-end -->

## What you will learn

- Choosing a product that can survive shipping and returns
- Finding and vetting suppliers beyond the obvious directory
- Building a store that looks trustworthy on a phone
- Pricing for ads, refunds and cash flow
- When to stop testing and when to reorder

## The product test

Light, hard to break, easy to explain in one photo, and not available in every shop in your city. If the only reason to buy is the ad, the business dies when the ad stops. Look for a reason the customer would come back or tell a friend.

## Suppliers

Ask for real dispatch times, a sample, and what happens when a parcel is lost. A supplier who answers in minutes before the sale and disappears after it will cost you more than the product. Keep two suppliers for anything that sells.

## The store

One product or a tight collection. Clear shipping times, a real refund policy, a contact page that answers, and product photos you have the right to use. Trust is the conversion rate.

## The maths

Price minus product, shipping, payment fees, expected refunds and ad cost. If the remainder is thin, raise the price or change the product. Most failed stores did not fail at marketing; they failed at unit economics.

## Scale slowly

Increase ad spend in steps, watch delivery times, and only reorder when the refund rate is stable. Cash flow kills more stores than bad ads.`,
  },
  {
    slug: "video-recording-editing",
    title: "Video Recording and Editing",
    description:
      "Light, sound, framing and an editing rhythm that keeps viewers watching — from phone footage to client-ready cuts.",
    thumbnail: "/courses/video-recording-editing.svg",
    tags: ["video", "editing", "freelancing"],
    order: 15,
    downloadUrl: "https://drive.google.com/u/0/uc?id=1k7f7D6Zb9Ogf65NNbXgTgQfB3_f0Vkzx&export=download",
    mdxContent: `# Video Recording and Editing

Viewers forgive a slightly soft image. They do not forgive bad sound or a cut that arrives three seconds too late. This course treats video as two skills: capture it cleanly, then cut it with intent.

<!-- preview-end -->

## What you will learn

- Framing and movement that look deliberate on a phone
- Lighting a room without buying a studio
- Recording clean audio in a noisy house
- An editing rhythm: cut on action, cut on breath, cut on meaning
- Export settings for YouTube, Instagram and client delivery

## Capture

Lock exposure and focus before you record. Put the subject's eyes on the upper third. Keep the camera still or move with a reason. Shoot ten seconds of room tone and a few seconds of extra handles on every shot; editing is much easier when you have room to breathe.

## Light

A window and a white wall beat a cheap ring light. Put the light source in front of the face, not behind. If the background is brighter than the subject, the camera will expose for the window and turn the face into a silhouette.

## Sound

Get the microphone within an arm's length of the mouth. Record a test, listen on headphones, and fix the noise before the take, not in the edit. A twenty-rupee foam windscreen is not a joke.

## The edit

Start with the story, not the timeline. Cut the first assembly fast, then watch it once without touching anything. Remove the parts you would skip as a viewer. Add music last, at a volume that never competes with speech. Captions are not optional; most people watch muted.

## Deliver

Ask the client for the platform and the aspect ratio before you start. Export H.264 for review, a high-bitrate master for archive, and name files clearly. The edit is done when the client can publish it without asking a question.`,
  },
];


async function main() {
  // Production must not ship the demo password, and re-running the seed must not
  // reset a password the admin has since changed.
  const adminEmail = process.env.ADMIN_EMAIL ?? "admin@venaxa.com";
  const adminPassword = process.env.ADMIN_PASSWORD ?? "ChangeMe123!";
  const passwordHash = await bcrypt.hash(adminPassword, 10);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      isAdmin: true,
      isActive: true,
      onboarded: true,
    },
    create: {
      email: adminEmail,
      passwordHash,
      provider: "credentials",
      fullName: "Venaxa Admin",
      referralCode: "VENAXA01",
      depth: 0,
      isActive: true,
      onboarded: true,
      isAdmin: true,
      walletBalance: 0,
    },
  });

  const settings = await prisma.settings.upsert({
    where: { id: "singleton" },
    update: {},
    create: {
      id: "singleton",
      l1Bonus: 200,
      l2Bonus: 100,
      l3Bonus: 100,
      l4Bonus: 100,
      l5Bonus: 50,
      pairBonus: 300,
      withdrawalMin: 500,
      payoutGateOn: true,
      maxWithdrawal: 100000,
      enabledGateways: ["jazzcash", "easypaisa", "upi", "binance"],
    },
  });

  for (const course of [...COURSES, ...MEMBER_COURSES]) {
    const { slug, ...data } = course;
    await prisma.course.upsert({
      where: { slug },
      // Create-only: course text and visibility are managed from Admin → Courses.
      update: {},
      create: { slug, ...data, isPublished: true },
    });
  }

  // Default deposit methods: all ten gateways, in the same order as the withdrawal list.
  // Accounts stay empty until an admin fills them in. A method starts Available only if its
  // withdrawal toggle is on, so both lists begin in the same state.
  const enabled = new Set(
    Array.isArray(settings.enabledGateways) ? settings.enabledGateways.filter((g): g is string => typeof g === "string") : [],
  );
  const methods = [
    { id: "jazzcash", name: "JazzCash", region: "Pakistan", currency: "PKR", price: 1000, accountLabel: "JazzCash account", txIdHint: "11-digit TID from the JazzCash SMS" },
    { id: "easypaisa", name: "EasyPaisa", region: "Pakistan", currency: "PKR", price: 1000, accountLabel: "EasyPaisa account", txIdHint: "Transaction ID from the EasyPaisa receipt" },
    { id: "nayapay", name: "NayaPay", region: "Pakistan", currency: "PKR", price: 1000, accountLabel: "NayaPay account", txIdHint: "Transaction ID from the NayaPay receipt" },
    { id: "sadapay", name: "SadaPay", region: "Pakistan", currency: "PKR", price: 1000, accountLabel: "SadaPay account", txIdHint: "Transaction ID from the SadaPay receipt" },
    { id: "bank", name: "Bank Transfer", region: "Pakistan", currency: "PKR", price: 1000, accountLabel: "Bank account (IBAN)", txIdHint: "Reference or transaction ID from your bank" },
    { id: "upi", name: "UPI", region: "India", currency: "INR", price: 800, accountLabel: "UPI ID", txIdHint: "12-digit UTR number" },
    { id: "gpay", name: "Google Pay", region: "India", currency: "INR", price: 800, accountLabel: "Google Pay UPI ID", txIdHint: "12-digit UTR number from Google Pay" },
    { id: "binance", name: "Binance Pay", region: "Global", currency: "USDT", price: 10, accountLabel: "Binance Pay ID", txIdHint: "Order ID from Binance Pay history" },
    { id: "usdt", name: "USDT (TRC20)", region: "Global", currency: "USDT", price: 10, accountLabel: "USDT TRC20 wallet address", txIdHint: "Transaction hash (TxID) from TronScan or your wallet" },
    { id: "btc", name: "Bitcoin", region: "Global", currency: "USD", price: 10, accountLabel: "Bitcoin (BTC) address", txIdHint: "Send the BTC equivalent, then paste the transaction hash" },
  ];

  for (const [index, method] of methods.entries()) {
    await prisma.paymentMethod.upsert({
      where: { id: method.id },
      update: { sortOrder: index + 1 },
      create: { ...method, sortOrder: index + 1, accountName: "", accountValue: "", isEnabled: enabled.has(method.id) },
    });
  }

  console.log(`Seeded admin ${admin.email} (${admin.id})`);
  console.log(`Seeded settings ${settings.id}`);
  console.log(`Seeded ${COURSES.length + MEMBER_COURSES.length} courses`);
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
