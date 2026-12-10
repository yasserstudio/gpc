import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type PageData } from "vitepress";

const SITE_URL = "https://yasserstudio.github.io/gpc";

interface BlogEntry {
  slug: string;
  title: string;
  date: string;
  description: string;
}

/** Blog posts for the sidebar and the RSS feed, newest first. Reads frontmatter only. */
function readBlogPosts(): BlogEntry[] {
  const dir = fileURLToPath(new URL("../blog", import.meta.url));
  const field = (fm: string, key: string) =>
    fm.match(new RegExp(`^${key}:\\s*"?(.*?)"?\\s*$`, "m"))?.[1] ?? "";
  return readdirSync(dir)
    .filter((f) => f.endsWith(".md") && f !== "index.md")
    .map((f) => {
      const fm = readFileSync(join(dir, f), "utf-8").split(/^---$/m)[1] ?? "";
      return {
        slug: f.replace(/\.md$/, ""),
        title: field(fm, "title"),
        date: field(fm, "date"),
        description: field(fm, "description"),
      };
    })
    .filter((p) => p.title && p.date)
    .sort((a, b) => (a.date > b.date ? -1 : 1));
}

const escapeXml = (v: string) =>
  v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const safeJsonLd = (v: unknown): string =>
  JSON.stringify(v).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");

// ── Sidebar icon helpers ─────────────────────────────────────────
const svg = (body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

const si = (icon: string, label: string) =>
  `<span class="si" aria-hidden="true">${icon}</span>${label}`;

const ICONS = {
  bookOpen: svg(
    `<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>`,
  ),
  terminal: svg(`<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>`),
  layers: svg(
    `<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>`,
  ),
  activity: svg(`<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>`),
  dollar: svg(
    `<line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>`,
  ),
  users: svg(
    `<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>`,
  ),
  pkg: svg(
    `<line x1="16.5" y1="9.4" x2="7.5" y2="4.21"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>`,
  ),
  shieldCheck: svg(
    `<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/>`,
  ),
  cpu: svg(
    `<rect x="9" y="9" width="6" height="6"/><rect x="2" y="2" width="20" height="20" rx="2"/><line x1="9" y1="2" x2="9" y2="9"/><line x1="15" y1="2" x2="15" y2="9"/><line x1="9" y1="15" x2="9" y2="22"/><line x1="15" y1="15" x2="15" y2="22"/><line x1="2" y1="9" x2="9" y2="9"/><line x1="2" y1="15" x2="9" y2="15"/><line x1="15" y1="9" x2="22" y2="9"/><line x1="15" y1="15" x2="22" y2="15"/>`,
  ),
  settings: svg(
    `<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>`,
  ),
  gitBranch: svg(
    `<line x1="6" y1="3" x2="6" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>`,
  ),
  layout: svg(
    `<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/>`,
  ),
  plug: svg(
    `<path d="M9 2v6"/><path d="M15 2v6"/><path d="M12 17v5"/><path d="M5 8h14v4a7 7 0 0 1-7 7 7 7 0 0 1-7-7V8z"/>`,
  ),
  wrench: svg(
    `<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>`,
  ),
  book: svg(
    `<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>`,
  ),
  arrowRight: svg(`<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>`),
};

function getPageDescription(page: PageData): string {
  const path = page.relativePath;
  const map: Record<string, string> = {
    "index.md":
      "Ship Android releases to Google Play from the terminal or CI. Upload AABs, stage rollouts, auto-halt on crash spikes, and monitor vitals. No browser, no Ruby.",
    "guide/index.md":
      "Get started with GPC, the Google Play Console command line tool. Install, authenticate, and ship your first release in minutes. A Fastlane alternative with no Ruby and no browser.",
    "guide/installation.md":
      "Install GPC via npm, Homebrew, or standalone binary. No Ruby, no JVM. Works on macOS, Linux, and Windows.",
    "guide/authentication.md":
      "Authenticate GPC with a service account or Application Default Credentials. Full setup guide for Play Console.",
    "guide/quick-start.md":
      "Five minutes to your first release. Authenticate, upload, promote, check vitals, and monitor reviews with GPC.",
    "commands/index.md":
      "Complete command reference for GPC: the Google Play Console CLI. 30+ commands covering every Play Console operation.",
    "commands/watch.md":
      "gpc watch: Real-time rollout monitoring with multi-metric vitals, threshold alerts, and auto-halt. Ship your release, then watch it from your terminal.",
    "commands/status.md":
      "gpc status: App health at a glance. Releases, vitals, and reviews in one command. Six parallel API calls in under 3 seconds.",
    "commands/releases.md":
      "gpc releases: Upload AAB from the command line, promote releases, manage staged rollouts, and automate Play Store releases in CI/CD.",
    "commands/vitals.md":
      "gpc vitals: Monitor Android crash rates, ANR, startup times, and rendering from the command line. Google Play vitals CLI with CI threshold gates.",
    "commands/reviews.md":
      "gpc reviews: List, filter, reply to, and export user reviews. Filter by stars, language, date.",
    "commands/listings.md":
      "gpc listings: Sync Play Store metadata, screenshots, and localizations from local files. Fastlane supply compatible metadata directory format.",
    "commands/publish.md":
      "gpc publish: End-to-end release in one command. Upload, assign track, and commit. Use gpc validate for dry-run.",
    "commands/subscriptions.md":
      "gpc subscriptions: Manage subscriptions, base plans, and offers using the modern Google Play monetization API.",
    "ci-cd/index.md":
      "Integrate GPC into GitHub Actions, GitLab CI, Bitbucket Pipelines, and CircleCI. Semantic exit codes, JSON output, vitals gates.",
    "ci-cd/github-actions.md":
      "Android release automation with GitHub Actions and GPC. Upload AAB, promote releases, gate rollouts on crash rates. CI/CD for Google Play.",
    "migration/from-fastlane.md":
      "Migrate from Fastlane supply to GPC: the modern Fastlane alternative for Android. Command mapping, metadata migration, and CI workflow examples.",
    "reference/environment-variables.md":
      "All GPC_* environment variables: authentication, output, network, debugging, and proxy configuration.",
    "reference/exit-codes.md":
      "GPC semantic exit codes: 0 success, 2 usage, 3 auth, 4 API, 5 network, 6 vitals threshold breach. CI scripting patterns.",
    "reference/stability.md":
      "What GPC 1.0 keeps stable under semver: commands, flags, exit codes, --json output, error codes, config and deprecation rules.",
    "reference/changelog.md": "GPC changelog: all notable changes across every release.",
    "advanced/architecture.md": "GPC system design, package architecture, and dependency graph.",
    "advanced/security.md":
      "GPC security model: credential handling, secrets redaction, audit logging, and threat model.",
    "advanced/plugins.md":
      "Build GPC plugins with lifecycle hooks and custom commands using the @gpc-cli/plugin-sdk.",
    "advanced/sdk-usage.md":
      "Google Play API TypeScript SDK: use @gpc-cli/api and @gpc-cli/auth as standalone libraries in any Node.js project. Typed client for all 238 endpoints including Play Custom App Publishing.",
    "commands/preflight.md":
      "gpc preflight: Scan your AAB against Google Play policies before submission. Offline, free, CI-ready. The missing compliance tool for Android.",
    "guide/preflight-deep-dive.md":
      "How the GPC preflight scanner works: 9 parallel scanners, offline AAB analysis, catches Google Play rejection reasons before submission. Real rejection examples, severity model, CI patterns, tuning guide.",
    "commands/init.md":
      "gpc init: Scaffold project config, metadata directory, and CI templates for Google Play Console CLI.",
    "commands/diff.md":
      "gpc diff: Preview release state and pending changes before publishing. Read-only, no mutations.",
    "commands/changelog.md":
      "gpc changelog: View release history from GitHub and generate release notes from local git commits with smart clustering.",
    "commands/rtdn.md":
      "gpc rtdn: Real-Time Developer Notifications. Decode Pub/Sub payloads, check configuration, debug subscription events.",
    // Guide
    "guide/configuration.md":
      "Configure GPC with .gpcrc.json, environment variables, and named profiles. XDG paths, precedence rules, and multi-app setup.",
    "guide/recipes.md":
      "Copy-pasteable GPC command snippets for common workflows. Upload, release, promote, rollouts, vitals, metadata sync, CI/CD patterns, monetization, and team management.",
    "guide/developer-verification.md":
      "Android developer verification and app registration: what's changing, the timeline, and how GPC helps you stay compliant.",
    "guide/games-publishing.md":
      "Manage Play Games Services achievement and leaderboard configurations from the terminal or CI/CD. Setup, JSON format, diff workflow, and pipeline automation.",
    "guide/enterprise-publishing.md":
      "Publish private apps to Managed Google Play via the Play Custom App Publishing API. Full walkthrough from account setup to CI/CD.",
    "guide/staged-rollout-strategy.md":
      "Staged rollout strategy for Google Play with GPC. Conservative and aggressive stage patterns, gpc train automation, vitals monitoring, auto-halt, CI/CD integration, and manual rollout control.",
    "guide/changelog-generation.md":
      "Generate GitHub Release notes from local git commits with smart clustering, jargon linting, and a paste-ready LLM prompt mode. Pipe directly into gh release create.",
    "guide/multilingual-release-notes.md":
      "Generate Play Store per-locale What's new text from git commits. 500-char budget per locale, auto-detect locales from your live listing, and AI-assisted translation via your own Anthropic, OpenAI, Google, or Vercel AI Gateway key.",
    "guide/screenshots.md":
      "Manage Google Play store media with GPC. Screenshots, feature graphics, icons, and TV banners. Image requirements, bulk sync workflows, localization, CI/CD recipes.",
    "guide/retention-offers.md":
      "Keep subscribers who start to cancel with Google Play retention offers. Cohort vs per-user offers, Google's eligibility rules and selection order, and what happens after a subscriber accepts.",
    "guide/plan-transitions.md":
      "Move Google Play subscribers from a student plan to the standard plan at renewal. Catalog setup, tentative vs definite transitions, re-verification, notifications and what changes after the move.",
    "guide/multi-account.md":
      "Manage multiple Google Play developer accounts with GPC profiles. Agency workflows, per-customer CI pipelines, service account key management, permission model, and limitations.",
    "guide/android-cli-interop.md":
      "Using GPC with Google's official Android CLI. Agent-first workflow: android create, android run, gpc preflight, gpc publish. SKILL.md skill packs, JSON output, semantic exit codes, LLM-ready prompts.",
    "commands/verify.md":
      "gpc verify: Android developer verification status, signing key audit, and readiness checklist. Check your account, app signing, and enforcement deadlines.",
    "guide/faq.md":
      "Frequently asked questions about GPC: authentication, CI/CD, Fastlane migration, troubleshooting, and production readiness.",
    "guide/free-to-use.md":
      "Why GPC is free to use and how source-available differs from open source. What you can do with the code, what is not for sale, and what may change after v1.0.0.",
    "users/index.md":
      "Teams and apps using GPC to ship Android releases. Opt-in adopter list with reciprocal backlink, Uses GPC badge, and early-access perks for listed teams.",
    // Commands: monetization
    "commands/one-time-products.md":
      "gpc one-time-products: Create, update, and manage one-time products and purchase options on Google Play.",
    "commands/purchase-options.md":
      "gpc purchase-options: Manage purchase options for one-time products on Google Play.",
    "commands/iap.md":
      "gpc iap: Legacy in-app products API. Use one-time-products for the modern API.",
    "commands/purchases.md":
      "gpc purchases: Verify purchases, manage subscriptions, process refunds, list voided purchases, and query orders.",
    "commands/pricing.md":
      "gpc pricing: Convert regional pricing across currencies with purchasing power parity via the Google Play API.",
    // Commands: distribution
    "commands/tracks.md":
      "gpc tracks: List, create, and manage release tracks (internal, alpha, beta, production, custom).",
    "commands/bundle.md":
      "gpc bundle: Analyze AAB/APK size per module and category. Compare builds. CI size gates with --threshold.",
    "commands/bundles.md":
      "gpc bundles: Query uploaded app bundles on Google Play. List, find by version code, and wait for processing in CI pipelines.",
    "commands/internal-sharing.md":
      "gpc internal-sharing: Upload AAB or APK for internal app sharing. Quick testing without creating a release.",
    "commands/generated-apks.md":
      "gpc generated-apks: List and download APKs generated by Google Play from your App Bundle.",
    "commands/system-apks.md":
      "gpc system-apks: Create, list, and download system APKs for OEM pre-installs from published App Bundles.",
    "commands/device-tiers.md":
      "gpc device-tiers: Manage device tier configurations for conditional delivery on Google Play.",
    // Commands: compliance
    "commands/data-safety.md":
      "gpc data-safety: View and update your app's data safety declaration on Google Play.",
    "commands/recovery.md":
      "gpc recovery: Create, deploy, and manage app recovery actions for critical issues.",
    "commands/external-transactions.md":
      "gpc external-transactions: Report and manage external transactions for alternative billing.",
    // Commands: monitoring
    "commands/anomalies.md":
      "gpc anomalies: Detect vitals quality spikes automatically via the Google Play Reporting API.",
    "commands/quota.md":
      "gpc quota: View Google Play API quota usage tracked from local audit log.",
    // Commands: team
    "commands/apps.md": "gpc apps: List accessible apps from your Google Play developer account.",
    "commands/setup.md":
      "gpc setup: Guided first-time setup for Google Play Console CLI. Auth, config, verification, and shell completion in one command.",
    "commands/auth.md":
      "gpc auth: Authenticate with a service account or ADC. Manage profiles and tokens.",
    "commands/config.md":
      "gpc config: View and manage GPC configuration. Set defaults, manage profiles, initialize config files.",
    "commands/users.md":
      "gpc users: Manage developer account users, invite team members, and control access permissions.",
    "commands/testers.md":
      "gpc testers: Add, remove, import, and export testers for any track on Google Play.",
    "commands/grants.md":
      "gpc grants: Manage per-app permission grants for developer account users.",
    "commands/reports.md":
      "gpc reports: Download financial and statistics reports from Google Play.",
    // Commands: system
    "commands/plugins.md":
      "gpc plugins: List, install, and manage GPC plugins for custom workflows.",
    "commands/install-skills.md":
      "gpc install-skills: Install AI agent skills for Claude Code, Cursor, and other AI coding assistants.",
    "commands/utility.md":
      "GPC utility commands: version, update, cache, feedback, and completion.",
    "commands/docs.md":
      "gpc docs: Access embedded documentation offline. List topics, show pages, search, generate AI agent reference, open in browser.",
    "commands/migrate.md":
      "gpc migrate: Migrate from Fastlane supply to GPC. Converts metadata, config, and CI workflows.",
    "commands/train.md":
      "gpc train: Automated staged rollout pipeline with time gates and crash/ANR quality gates.",
    "commands/games.md":
      "gpc games: Manage Play Games Services achievement and leaderboard configurations. CRUD operations via the Games Configuration API.",
    "commands/enterprise.md":
      "gpc enterprise: Manage private enterprise app distribution via Managed Google Play.",
    "commands/app-signing.md":
      "gpc app-signing: Enroll and rotate Play App Signing keys hosted in your own Google Cloud KMS. Advanced, compliance-driven use only.",
    // CI/CD
    "ci-cd/gitlab-ci.md":
      "Use GPC in GitLab CI to automate Google Play releases, vitals monitoring, and metadata sync.",
    "ci-cd/bitbucket.md":
      "Use GPC in Bitbucket Pipelines to automate Google Play releases and quality gates.",
    "ci-cd/circleci.md":
      "Use GPC in CircleCI to automate Google Play releases and vitals-gated deployments.",
    "ci-cd/vitals-gates.md":
      "Gate deployments on crash and ANR rates. Exit code 6 halts your pipeline when thresholds are breached.",
    // Migration
    "migration/from-console-ui.md":
      "Replace Play Console UI workflows with GPC CLI commands. 60+ task-to-command mappings.",
    // Alternatives
    "alternatives/fastlane.md":
      "GPC vs Fastlane supply: 238 endpoints vs ~20, Node.js vs Ruby, plus vitals, reviews, subscriptions, preflight scanning, and Managed Google Play private app publishing.",
    "alternatives/index.md":
      "Compare every Google Play Console CLI tool: GPC (238 endpoints), Fastlane supply, gradle-play-publisher, and Go-based CLIs. Feature matrix, API coverage, runtime, CI/CD support, and how to choose.",
    "alternatives/android-release-automation.md":
      "Automate Android releases with GPC. Upload, promote, staged rollout, vitals gating, and monitoring from the command line or CI/CD.",
    "alternatives/gradle-play-publisher.md":
      "GPC vs gradle-play-publisher: coexistence (GPP for build-time uploads + GPC for vitals, reviews, subscriptions, preflight, Managed Google Play) or full replacement.",
    // Reference
    "reference/json-contract.md":
      "GPC JSON output contract: structured response format for CI/CD scripting and automation.",
    "reference/api-coverage.md":
      "Complete Google Play Developer API coverage map. 238 endpoints across Android Publisher v3, Play Developer Reporting, and Play Custom App Publishing.",
    "reference/deprecations.md":
      "Deprecated Google Play API endpoints and GPC commands. Migration timelines and replacement commands.",
    "reference/play-api-quirks.md":
      "Where the Google Play Developer API differs from its docs: wrong response shapes, case-sensitive routes, hidden pagination limits, misleading 403s, and how GPC handles each.",
    "reference/rate-limits.md":
      "Google Play API rate limits, GPC's 6-bucket rate limiter, quota monitoring, and best practices for staying within limits.",
    // Advanced
    "advanced/conventions.md":
      "GPC code conventions: TypeScript strict mode, ESM, named exports, testing patterns, git workflow.",
    "advanced/error-codes.md":
      "All GPC error codes with causes, exit codes, and suggested fixes. 40+ typed errors.",
    "advanced/troubleshooting.md":
      "Troubleshoot GPC: common errors, auth failures, upload issues, network problems, and debug mode.",
    "advanced/skills.md":
      "18 AI agent skills for GPC: teach Claude Code, Cursor, and other AI assistants to use Google Play CLI.",
    // Glossary
    "glossary/index.md":
      "Play Store glossary. Plain-English definitions for AAB, APK, ANR, vitals, service accounts, Managed Google Play, edit lifecycle, and more. Each entry links to the GPC command that operates on it.",
    "glossary/aab.md":
      "What is an Android App Bundle (AAB)? Google Play's preferred upload format since 2021. Required for new apps. How GPC uploads and scans AABs via gpc releases upload and gpc preflight.",
    "glossary/apk.md":
      "What is an APK (Android Package Kit)? The original Android install format. Still valid for existing apps and sideloading. How it compares to AAB. How GPC handles APK uploads.",
    "glossary/staged-rollout.md":
      "What is a staged rollout on Google Play? Percentage-based release to production users. How to start, halt, resume, increase, and automate rollouts with gpc releases rollout and gpc train.",
    "glossary/anr.md":
      "What is an ANR (Application Not Responding) on Android? How Google Play tracks it, thresholds that trigger Bad Behavior flags, and how gpc vitals anr gates CI on ANR rate.",
    "glossary/google-play-vitals.md":
      "What are Google Play Vitals? The operational health metrics system that tracks crashes, ANRs, startup, rendering, battery, wakeups, and LMK. How GPC exposes every metric via gpc vitals.",
    "glossary/play-service-account.md":
      "What is a Google Play service account? The IAM identity for CI/CD access to the Play Developer API. How to create one, grant permissions, and authenticate with GPC.",
    "glossary/managed-google-play.md":
      "What is Managed Google Play? Google's enterprise app distribution model for managed Android devices. How to publish private apps to specific customer orgs with gpc enterprise publish.",
    "glossary/play-custom-app-publishing.md":
      "What is the Play Custom App Publishing API? The Google Play API for publishing private enterprise apps to specific organizations. GPC is the first CLI to wrap it.",
    "glossary/play-edit-lifecycle.md":
      "What is the Google Play edit lifecycle? The atomic session model for Play Developer API mutations. How GPC handles open, commit, and discard under the hood.",
    "glossary/fastlane-metadata-format.md":
      "What is the Fastlane metadata format? The directory convention Fastlane supply uses for Play Store listings. GPC reads and writes the same format via gpc listings push and pull.",
    // Blog
    "blog/index.md":
      "GPC blog: updates, guides, and analysis for Android developers shipping to Google Play from the command line.",
    "blog/google-io-2026-what-changed.md":
      "Google I/O 2026 impact on Android developer tools. Android CLI 1.0 stable, AI Studio internal-track publishing, Play Developer API changes, and what it means for GPC.",
  };
  return map[path] ?? `GPC documentation: ${page.title ?? "Google Play Console CLI"}`;
}

export default defineConfig({
  title: "GPC: Google Play Console CLI",
  description:
    "Ship Android releases to Google Play from the terminal or CI. Upload AABs, stage rollouts, auto-halt on crash spikes, monitor vitals, and sync store metadata. No browser, no Ruby.",

  base: "/gpc/",
  lang: "en-US",
  cleanUrls: true,
  metaChunk: true,

  markdown: {
    // Single theme in both modes: the obsidian code-block background
    // (#090f1a light / #04060e dark) is a brand choice. Using
    // github-dark tokens (brighter than github-dark-dimmed) keeps
    // string values legible on the near-black bg instead of fading
    // them to dark-blue-on-dark-blue.
    theme: "github-dark",
    lineNumbers: true,
    image: { lazyLoading: true },
  },

  head: [
    [
      "link",
      {
        rel: "alternate",
        type: "application/rss+xml",
        title: "GPC Blog",
        href: "https://yasserstudio.github.io/gpc/blog/feed.xml",
      },
    ],
    // Google Analytics 4
    ["script", { async: "", src: "https://www.googletagmanager.com/gtag/js?id=G-LS7V08EJHQ" }],
    [
      "script",
      {},
      "window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','G-LS7V08EJHQ')",
    ],

    // Referrer-Policy is the only security header effective as a meta tag on GitHub Pages
    ["meta", { name: "referrer", content: "strict-origin-when-cross-origin" }],

    ["link", { rel: "icon", href: "/gpc/favicon.png", type: "image/png" }],
    ["link", { rel: "preconnect", href: "https://fonts.googleapis.com" }],
    ["link", { rel: "preconnect", href: "https://fonts.gstatic.com", crossorigin: "" }],
    ["link", { rel: "dns-prefetch", href: "https://fonts.googleapis.com" }],
    ["link", { rel: "dns-prefetch", href: "https://fonts.gstatic.com" }],
    ["meta", { property: "og:type", content: "website" }],
    ["meta", { property: "og:site_name", content: "GPC: Google Play Console CLI" }],
    ["meta", { property: "og:locale", content: "en_US" }],
    [
      "script",
      { type: "application/ld+json" },
      safeJsonLd({
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: "GPC: Google Play Console CLI",
        description:
          "The complete Google Play CLI. 238 API endpoints including Managed Google Play. Upload AABs, manage releases, monitor crash rates, sync metadata, publish private enterprise apps. Fastlane alternative for Android.",
        applicationCategory: "DeveloperApplication",
        operatingSystem: "macOS, Linux, Windows",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
          availability: "https://schema.org/InStock",
        },
        url: "https://yasserstudio.github.io/gpc/",
        downloadUrl: "https://www.npmjs.com/package/@gpc-cli/cli",
        installUrl: "https://www.npmjs.com/package/@gpc-cli/cli",
        codeRepository: "https://github.com/yasserstudio/gpc",

        programmingLanguage: "TypeScript",
        softwareVersion: "1.3.0",
        releaseNotes: "https://yasserstudio.github.io/gpc/reference/changelog",
        documentation: "https://yasserstudio.github.io/gpc/",
        author: {
          "@type": "Person",
          name: "Yasser Berrehail",
          url: "https://yasser.studio",
          sameAs: [
            "https://github.com/yasserstudio",
            "https://x.com/yassersstudio",
            "https://www.linkedin.com/in/yasserberrehail/",
          ],
        },
      }),
    ],
    [
      "script",
      { type: "application/ld+json" },
      safeJsonLd({
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "GPC Documentation",
        url: "https://yasserstudio.github.io/gpc/",
        description:
          "Documentation for GPC, the Google Play Console CLI. Guides, command reference, CI/CD integration, and API coverage.",
        publisher: {
          "@type": "Person",
          name: "Yasser Berrehail",
          url: "https://yasser.studio",
        },
      }),
    ],
    ["meta", { name: "twitter:card", content: "summary_large_image" }],
    ["meta", { name: "twitter:site", content: "@yassersstudio" }],
    ["meta", { name: "twitter:creator", content: "@yassersstudio" }],
    [
      "meta",
      {
        name: "keywords",
        content:
          "google play cli, play console command line tool, fastlane supply alternative, fastlane alternative android, upload aab command line, google play vitals cli, google play api typescript, android release automation, automate play store release, play store metadata sync, monitor android crash rate, google play rollout automation, aab upload ci cd",
      },
    ],
  ],

  lastUpdated: true,

  buildEnd({ outDir }) {
    const posts = readBlogPosts();
    const items = posts
      .map(
        (p) => `    <item>
      <title>${escapeXml(p.title)}</title>
      <link>${SITE_URL}/blog/${p.slug}</link>
      <guid>${SITE_URL}/blog/${p.slug}</guid>
      <pubDate>${new Date(`${p.date}T00:00:00Z`).toUTCString()}</pubDate>
      <description>${escapeXml(p.description)}</description>
    </item>`,
      )
      .join("\n");
    const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>GPC Blog</title>
    <link>${SITE_URL}/blog/</link>
    <atom:link href="${SITE_URL}/blog/feed.xml" rel="self" type="application/rss+xml"/>
    <description>Shipping Android releases to Google Play from the terminal and CI.</description>
    <language>en-us</language>
${items}
  </channel>
</rss>
`;
    writeFileSync(join(outDir, "blog", "feed.xml"), feed);
  },

  transformPageData(pageData) {
    const desc = getPageDescription(pageData);
    const title = pageData.title
      ? `${pageData.title} | GPC: Google Play Console CLI`
      : "GPC: Google Play Console CLI";
    const canonicalPath = pageData.relativePath.replace(/index\.md$/, "").replace(/\.md$/, "");
    const canonicalUrl = `https://yasserstudio.github.io/gpc/${canonicalPath}`;

    // Override VitePress default description with per-page description
    pageData.description = desc;

    // Blog posts carry their own social preview (frontmatter ogImage, a JPEG under
    // public/); everything else uses the site card.
    const ogImage =
      typeof pageData.frontmatter.ogImage === "string"
        ? `${SITE_URL}${pageData.frontmatter.ogImage}`
        : `${SITE_URL}/og-image.png`;

    pageData.frontmatter.head ??= [];
    pageData.frontmatter.head.push(
      // Canonical
      ["link", { rel: "canonical", href: canonicalUrl }],
      // Open Graph (dynamic per page)
      ["meta", { property: "og:title", content: title }],
      ["meta", { property: "og:description", content: desc }],
      ["meta", { property: "og:url", content: canonicalUrl }],
      ["meta", { property: "og:image", content: ogImage }],
      // Twitter (dynamic per page)
      ["meta", { name: "twitter:title", content: title }],
      ["meta", { name: "twitter:description", content: desc }],
      ["meta", { name: "twitter:image", content: ogImage }],
    );

    // FAQPage schema on FAQ page
    if (pageData.relativePath === "guide/faq.md") {
      const faqSchema = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "Does GPC collect telemetry?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "No. GPC sends no telemetry, usage analytics or crash reports, and needs no account. Your Play data goes only to Google's APIs. Apart from those, it checks the npm registry for updates at most once a day (skipped in CI, off with GPC_NO_UPDATE_CHECK=1) and contacts GitHub or your own LLM provider only for the commands that need them.",
            },
          },
          {
            "@type": "Question",
            name: "Can GPC tell me if my app is ready to release?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Yes. gpc doctor --score gives an A–F release-readiness grade based on authentication, API access, configuration, credential hygiene, connectivity, and signing-key consistency. Add --badge for a shareable shields.io README badge and --json for a machine-readable breakdown in CI.",
            },
          },
          {
            "@type": "Question",
            name: "Can GPC analyze or summarize my Google Play reviews?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Yes. gpc status --full adds a local topic, sentiment, and keyword breakdown of recent reviews, and gpc reviews list --sort newest|oldest|rating sorts them. The analysis runs locally with no external NLP service, so no review text leaves your machine.",
            },
          },
          {
            "@type": "Question",
            name: "How is GPC different from Fastlane supply?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "GPC covers 238 Google Play API endpoints. Fastlane supply covers about 20. GPC adds reviews, vitals, subscriptions, reports, preflight scanning, and more. No Ruby required.",
            },
          },
          {
            "@type": "Question",
            name: "What authentication method should I use?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Use a service account for CI/CD pipelines and local development. To use your own Google account, sign in with gcloud auth application-default login and GPC uses it as Application Default Credentials, which also work in Google Cloud environments.",
            },
          },
          {
            "@type": "Question",
            name: "Can I use GPC in CI/CD?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Yes. Every GPC command takes --json (or --ci for JSON plus no prompts), uses semantic exit codes (0-6), and supports env var configuration. Works with GitHub Actions, GitLab CI, Bitbucket, and CircleCI.",
            },
          },
          {
            "@type": "Question",
            name: "Is GPC free?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Yes. GPC is free to use. The code is on GitHub. No account or subscription required.",
            },
          },
          {
            "@type": "Question",
            name: "Is it stable enough for production CI/CD?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "3,378 tests across 7 packages at 90%+ line coverage. Every write operation supports --dry-run. Semantic exit codes for CI branching.",
            },
          },
          {
            "@type": "Question",
            name: "How do I upload an AAB from the command line?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Run gpc releases upload app-release.aab --track internal. Add --rollout for staged rollouts, --changelog-ai --locales auto for AI-translated release notes, or --dry-run to validate.",
            },
          },
          {
            "@type": "Question",
            name: "How do I translate Play Store release notes?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Run gpc changelog generate --target play-store --locales auto --ai. Bring your own LLM key (Anthropic, OpenAI, Google, or Vercel AI Gateway). 500-character budget enforcement per locale.",
            },
          },
          {
            "@type": "Question",
            name: "Does GPC work with Managed Google Play?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Yes. GPC is the first Android publishing CLI to support the Play Custom App Publishing API. Publish private enterprise apps via gpc enterprise publish.",
            },
          },
          {
            "@type": "Question",
            name: "Will my app listing be shared with third-party US app stores?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Starting July 22, 2026, Google Play makes US app and game listings available to enrolled third-party US Android app stores to comply with a US court order, unless you opt out by July 22, 2026. This is a Play Console setting with no Play Developer API, so GPC cannot change it for you. Opt out in the Play Console.",
            },
          },
        ],
      };
      pageData.frontmatter.head.push([
        "script",
        { type: "application/ld+json" },
        safeJsonLd(faqSchema),
      ]);
    }

    // FAQPage schema on /alternatives/fastlane
    if (pageData.relativePath === "alternatives/fastlane.md") {
      const fastlaneFaqSchema = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "Is GPC a drop-in replacement for Fastlane supply?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "For uploads, tracks, rollouts, and metadata sync, yes. Most commands map one-to-one and Fastlane metadata directories work directly with GPC. For the more than 200 API endpoints Fastlane does not cover (vitals, reviews, subscriptions, reports, Managed Google Play), GPC adds capability rather than replacing it.",
            },
          },
          {
            "@type": "Question",
            name: "Does my existing Google Play service account work with GPC?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Yes. GPC uses the same Google Play Developer API v3 service account you already created for Fastlane. No new credentials and no additional IAM roles required.",
            },
          },
          {
            "@type": "Question",
            name: "Can I run GPC alongside Fastlane during migration?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Yes. GPC and Fastlane supply do not conflict. A common migration pattern is to keep Fastlane for uploads and add GPC for capabilities Fastlane does not cover (preflight scanning, vitals, reviews). Migrate the upload step after the team is comfortable.",
            },
          },
          {
            "@type": "Question",
            name: "How much of the Fastlane supply API does GPC replace?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Fastlane supply covers roughly 20 Google Play Developer API endpoints. GPC covers 238 across Android Publisher v3, Play Developer Reporting v1beta1, and Play Custom App Publishing v1. GPC adds more than 200 endpoints Fastlane does not cover, including vitals, reviews, subscriptions, reports, and private enterprise app publishing.",
            },
          },
          {
            "@type": "Question",
            name: "Do I need to rewrite my Fastfile to use GPC?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "No. GPC is a standalone CLI and does not require a Fastfile or a Ruby runtime. If Fastlane stays for iOS, the Fastfile is unchanged. If migrating fully off Fastlane, replace fastlane supply invocations in CI scripts with gpc releases upload.",
            },
          },
        ],
      };
      pageData.frontmatter.head.push([
        "script",
        { type: "application/ld+json" },
        safeJsonLd(fastlaneFaqSchema),
      ]);
    }

    // FAQPage schema on troubleshooting page
    if (pageData.relativePath === "advanced/troubleshooting.md") {
      const troubleshootingFaqSchema = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "How do I fix GPC authentication errors?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Run gpc doctor to check credentials. Common fixes: verify service account JSON path, ensure API access is enabled in Google Cloud Console, check that the service account has Play Console permissions. Use GPC_DEBUG=1 for detailed logs.",
            },
          },
          {
            "@type": "Question",
            name: "How do I fix changesNotSentForReview error?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Add --changes-not-sent-for-review to your upload or promote command. This flag is required when your app has pending policy compliance issues or is in a review state. GPC auto-rescues this error since v0.9.69.",
            },
          },
          {
            "@type": "Question",
            name: "How do I debug GPC network errors?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Set GPC_DEBUG=1 to see full HTTP request/response details. Check proxy settings with GPC_PROXY or HTTPS_PROXY. Run gpc doctor to verify API connectivity. Common cause: corporate firewalls blocking googleapis.com.",
            },
          },
        ],
      };
      pageData.frontmatter.head.push([
        "script",
        { type: "application/ld+json" },
        safeJsonLd(troubleshootingFaqSchema),
      ]);
    }

    // FAQPage schema on /alternatives/index: comparison hub page
    if (pageData.relativePath === "alternatives/index.md") {
      const altIndexFaqSchema = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "Can any CLI tool create new apps on Google Play?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "No. Google Play has no public API for app creation. Every CLI tool requires that you create the app once in the Play Console web UI. After that, the CLI handles the full lifecycle.",
            },
          },
          {
            "@type": "Question",
            name: "Which Google Play CLI tool has the most complete API coverage?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "GPC, with 238 endpoints. This includes the full Google Play Developer API v3 surface plus the Play Custom App Publishing API for Managed Google Play. The next closest covers around 80 endpoints.",
            },
          },
          {
            "@type": "Question",
            name: "Do I need Node.js to run GPC?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "No. GPC is available as a standalone binary for macOS (arm64, x64), Linux (arm64, x64), and Windows (x64) with no runtime dependencies.",
            },
          },
          {
            "@type": "Question",
            name: "Can I use GPC and Fastlane together?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Yes. GPC reads Fastlane's metadata directory format. You can migrate incrementally, command by command, keeping Fastlane for iOS while using GPC for Android.",
            },
          },
        ],
      };
      pageData.frontmatter.head.push([
        "script",
        { type: "application/ld+json" },
        safeJsonLd(altIndexFaqSchema),
      ]);
    }

    // FAQPage schema on /guide/android-cli-interop: addresses the recurring
    // "Does Google's CLI replace GPC?" misconception.
    if (pageData.relativePath === "guide/android-cli-interop.md") {
      const androidCliFaqSchema = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "Does Google's Android CLI replace GPC?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "No. Google's Android CLI covers environment setup, project creation, and device management. It does not publish to the Play Store, manage tracks or rollouts, read vitals, or sync metadata. GPC handles that half of the workflow via 230 typed Play API endpoints.",
            },
          },
          {
            "@type": "Question",
            name: "Does GPC depend on Google's Android CLI?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "No. GPC is independent. It operates on any AAB or APK regardless of how it was built. Use Gradle directly, Google's Android CLI, or any other build tool. GPC only requires a valid bundle and a Google Play service account.",
            },
          },
          {
            "@type": "Question",
            name: "Which tool builds the AAB and which tool uploads it?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Google's Android CLI (or Gradle) builds the AAB. GPC uploads it to the Play Store. A common agent-driven flow is: android create and android run to scaffold and build, gpc preflight to scan for policy violations, gpc releases upload to ship.",
            },
          },
          {
            "@type": "Question",
            name: "Do I need both tools in my CI pipeline?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Only if you want agent-driven scaffolding and device management. Most CI pipelines already have Gradle configured for builds. In that case, just add GPC for the Play Store side: gpc preflight, gpc releases upload, gpc releases promote.",
            },
          },
          {
            "@type": "Question",
            name: "Can agents drive the full Android publish pipeline end-to-end?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Yes. Google's Android CLI exposes build and device management to agents. GPC exposes publishing to agents via semantic exit codes, JSON output, and 238 typed endpoints. Together they cover scaffold through production release.",
            },
          },
        ],
      };
      pageData.frontmatter.head.push([
        "script",
        { type: "application/ld+json" },
        safeJsonLd(androidCliFaqSchema),
      ]);
    }

    // FAQPage schema on /migration/from-fastlane
    if (pageData.relativePath === "migration/from-fastlane.md") {
      const migrationFaqSchema = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "Can I migrate from Fastlane to GPC incrementally?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Yes. GPC and Fastlane do not conflict. A typical migration keeps Fastlane for uploads initially and adds GPC for capabilities Fastlane does not cover, such as vitals gating, preflight scanning, and reviews. Migrate the upload step when the team is comfortable.",
            },
          },
          {
            "@type": "Question",
            name: "Does GPC read Fastlane metadata directories?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Yes. gpc listings push and gpc listings pull read and write the same directory convention Fastlane supply uses (fastlane/metadata/android/<locale>/). No conversion step required.",
            },
          },
          {
            "@type": "Question",
            name: "How do I convert Fastlane's --rollout 0.1 to GPC?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Fastlane uses decimal rollout (0.1 means 10%). GPC uses percentage (--rollout 10 means 10%). The runtime behavior is identical.",
            },
          },
          {
            "@type": "Question",
            name: "What environment variables does GPC read?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "GPC reads GPC_SERVICE_ACCOUNT (path or JSON contents of the service account key), GPC_APP (default package name), and GPC_PROFILE (config profile name). Fastlane's SUPPLY_JSON_KEY and related env vars are not read directly, but the same service-account key file works with GPC unchanged.",
            },
          },
          {
            "@type": "Question",
            name: "Does migrating to GPC affect my Fastfile for iOS?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "No. GPC only handles Google Play. If you use Fastlane for iOS (fastlane deliver, fastlane pilot), the Fastfile is unchanged. Replace only the fastlane supply invocations in your Android lane with gpc releases upload.",
            },
          },
        ],
      };
      pageData.frontmatter.head.push([
        "script",
        { type: "application/ld+json" },
        safeJsonLd(migrationFaqSchema),
      ]);
    }

    // BlogPosting schema on blog posts
    if (pageData.relativePath.startsWith("blog/") && pageData.relativePath !== "blog/index.md") {
      const fm = pageData.frontmatter;
      let dateStr = "";
      try {
        if (fm.date) dateStr = new Date(fm.date).toISOString().slice(0, 10);
      } catch {}
      const modifiedStr = pageData.lastUpdated
        ? new Date(pageData.lastUpdated).toISOString().slice(0, 10)
        : dateStr;
      const blogSchema = {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: pageData.title ?? fm.title ?? "",
        description: desc,
        ...(dateStr ? { datePublished: dateStr, dateModified: modifiedStr } : {}),
        author: {
          "@type": "Person",
          name: fm.author ?? "Yasser Berrehail",
          url: "https://yasser.studio",
        },
        publisher: {
          "@type": "Person",
          name: "Yasser Berrehail",
          url: "https://yasser.studio",
        },
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": canonicalUrl,
        },
        ...(Array.isArray(fm.tags) ? { keywords: (fm.tags as string[]).join(", ") } : {}),
      };
      pageData.frontmatter.head.push(
        ["script", { type: "application/ld+json" }, safeJsonLd(blogSchema)],
        ["meta", { property: "og:type", content: "article" }],
        ["meta", { property: "article:published_time", content: dateStr }],
        ["meta", { property: "article:author", content: fm.author ?? "Yasser Berrehail" }],
        ...(Array.isArray(fm.tags)
          ? (fm.tags as string[]).map(
              (tag: string) =>
                ["meta", { property: "article:tag", content: tag }] as [
                  string,
                  Record<string, string>,
                ],
            )
          : []),
      );
    }

    // HowTo schema on tutorial pages
    const howToByPath: Record<
      string,
      { name: string; description: string; step: Array<{ name: string; text: string }> }
    > = {
      "guide/quick-start.md": {
        name: "Get started with GPC: Google Play Console CLI",
        description:
          "Install GPC, authenticate, and run your first Google Play command in 5 minutes.",
        step: [
          { name: "Install", text: "npm install -g @gpc-cli/cli" },
          { name: "Authenticate", text: "gpc auth login --service-account path/to/key.json" },
          { name: "Verify", text: "gpc doctor" },
          { name: "Check status", text: "gpc status" },
          { name: "Upload", text: "gpc releases upload app.aab --track internal" },
        ],
      },
      "guide/android-cli-interop.md": {
        name: "Publish an Android app using Google's Android CLI with GPC",
        description:
          "End-to-end agent-driven workflow from project creation to Play Store release. Google's Android CLI builds the AAB; GPC ships it to the store.",
        step: [
          { name: "Scaffold a new Android project", text: "android create my-app" },
          { name: "Build a release AAB", text: "android build release" },
          { name: "Scan the AAB for policy violations", text: "gpc preflight app.aab" },
          {
            name: "Upload to the internal track",
            text: "gpc releases upload app.aab --track internal",
          },
          {
            name: "Promote to production with staged rollout",
            text: "gpc releases promote --from internal --to production --rollout 10",
          },
        ],
      },
      "guide/multilingual-release-notes.md": {
        name: "Generate Play Store release notes in every language",
        description:
          "Turn your git log into per-locale Play Store What's New text with an enforced 500-character budget and optional AI-assisted translation.",
        step: [
          {
            name: "Generate source-locale notes from commits",
            text: "gpc changelog generate --target play-store --locales auto",
          },
          {
            name: "Translate non-source locales via your own LLM key",
            text: "gpc changelog generate --target play-store --locales auto --ai",
          },
          {
            name: "Preview the translation prompt before spending tokens",
            text: "gpc --dry-run changelog generate --target play-store --locales auto --ai",
          },
          {
            name: "Write translated notes into the draft release",
            text: "gpc changelog generate --target play-store --locales auto --ai --apply",
          },
        ],
      },
      "guide/enterprise-publishing.md": {
        name: "Publish a private Android app to enterprise customers",
        description:
          "Use the Play Custom App Publishing API through GPC to ship private apps to managed Google Play customers in a single CI/CD command.",
        step: [
          {
            name: "Enable the Play Custom App Publishing API",
            text: "Enable the API in your service-account project and grant the service account the Custom App Publisher role.",
          },
          { name: "Verify service-account permissions", text: "gpc doctor" },
          {
            name: "Publish the private app",
            text: 'gpc enterprise publish ./app.aab --account 1234567890 --title "My Internal App" --org-id customer-acme',
          },
          {
            name: "Verify on a managed device",
            text: "Confirm the app appears in Managed Google Play for the target organization and installs successfully.",
          },
        ],
      },
      "guide/changelog-generation.md": {
        name: "Generate GitHub Release notes from git commits",
        description:
          "Read your local git log, cluster related commits, lint subject lines, and emit a canonical GitHub Release markdown body in one command.",
        step: [
          { name: "Generate the release markdown", text: "gpc changelog generate" },
          {
            name: "Pipe directly to GitHub Release creation",
            text: "gpc changelog generate | gh release create v1.2.3 -F -",
          },
          {
            name: "Emit JSON for custom pipelines",
            text: "gpc changelog generate --format json",
          },
          {
            name: "Emit an LLM prompt to polish with an AI tool",
            text: "gpc changelog generate --format prompt | pbcopy",
          },
        ],
      },
    };
    const howToEntry = howToByPath[pageData.relativePath];
    if (howToEntry) {
      pageData.frontmatter.head.push([
        "script",
        { type: "application/ld+json" },
        safeJsonLd({
          "@context": "https://schema.org",
          "@type": "HowTo",
          name: howToEntry.name,
          description: howToEntry.description,
          step: howToEntry.step.map((s) => ({
            "@type": "HowToStep",
            name: s.name,
            text: s.text,
          })),
        }),
      ]);
    }

    // BreadcrumbList schema on all pages
    const parts = canonicalPath.split("/").filter(Boolean);
    if (parts.length > 0) {
      const breadcrumbs = [
        {
          "@type": "ListItem",
          position: 1,
          name: "GPC",
          item: "https://yasserstudio.github.io/gpc/",
        },
        ...parts.map((p, i) => ({
          "@type": "ListItem",
          position: i + 2,
          name: p.replace(/-/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase()),
          item: `https://yasserstudio.github.io/gpc/${parts.slice(0, i + 1).join("/")}/`,
        })),
      ];
      pageData.frontmatter.head.push([
        "script",
        { type: "application/ld+json" },
        safeJsonLd({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: breadcrumbs,
        }),
      ]);
    }
  },

  sitemap: {
    hostname: "https://yasserstudio.github.io/gpc/",
  },

  themeConfig: {
    logo: "/logo.png",
    siteTitle: "Google Play Console CLI",

    outline: { level: [2, 3], label: "On this page" },
    externalLinkIcon: true,
    darkModeSwitchLabel: "Theme",
    sidebarMenuLabel: "Navigation",
    returnToTopLabel: "Back to top",
    docFooter: { prev: "Previous", next: "Next" },
    lastUpdated: {
      text: "Last updated",
      formatOptions: { dateStyle: "short" },
    },

    nav: [
      { text: "Guide", link: "/guide/" },
      { text: "Commands", link: "/commands/" },
      { text: "CI/CD", link: "/ci-cd/" },
      {
        text: "Reference",
        items: [
          { text: "Environment Variables", link: "/reference/environment-variables" },
          { text: "Exit Codes", link: "/reference/exit-codes" },
          { text: "JSON Output Contract", link: "/reference/json-contract" },
          { text: "Versioning and Stability", link: "/reference/stability" },
          { text: "API Coverage Map", link: "/reference/api-coverage" },
          { text: "Rate Limits", link: "/reference/rate-limits" },
          { text: "Play API Quirks", link: "/reference/play-api-quirks" },
          { text: "Changelog", link: "/reference/changelog" },
          { text: "Deprecations", link: "/reference/deprecations" },
          { text: "Error Codes", link: "/advanced/error-codes" },
          { text: "Troubleshooting", link: "/advanced/troubleshooting" },
        ],
      },
      { text: "Blog", link: "/blog/" },
    ],

    sidebar: {
      "/guide/": [
        {
          text: si(ICONS.bookOpen, "Getting Started"),
          items: [
            { text: "What is GPC?", link: "/guide/" },
            { text: "Installation", link: "/guide/installation" },
            { text: "Quick Start", link: "/guide/quick-start" },
            { text: "Authentication", link: "/guide/authentication" },
            { text: "Configuration", link: "/guide/configuration" },
            { text: "Recipes", link: "/guide/recipes" },
          ],
        },
        {
          text: si(ICONS.layers, "Publishing"),
          collapsed: false,
          items: [
            { text: "Generating Release Notes", link: "/guide/changelog-generation" },
            { text: "Multilingual Release Notes", link: "/guide/multilingual-release-notes" },
            { text: "Preflight Deep-Dive", link: "/guide/preflight-deep-dive" },
            { text: "Store Listings & Screenshots", link: "/guide/screenshots" },
            { text: "Enterprise Publishing", link: "/guide/enterprise-publishing" },
            { text: "Games Publishing", link: "/guide/games-publishing" },
            {
              text: "Staged Rollout Strategy",
              link: "/guide/staged-rollout-strategy",
            },
          ],
        },
        {
          text: si(ICONS.settings, "Advanced"),
          collapsed: false,
          items: [
            { text: "Developer Verification", link: "/guide/developer-verification" },
            { text: "Retention Offers", link: "/guide/retention-offers" },
            { text: "Plan Transitions", link: "/guide/plan-transitions" },
            { text: "Multiple Developer Accounts", link: "/guide/multi-account" },
            { text: "Android CLI Interop", link: "/guide/android-cli-interop" },
          ],
        },
        {
          text: si(ICONS.arrowRight, "Switching to GPC"),
          collapsed: false,
          items: [
            { text: "From Fastlane", link: "/migration/from-fastlane" },
            { text: "From Console UI", link: "/migration/from-console-ui" },
          ],
        },
        {
          text: si(ICONS.book, "Resources"),
          collapsed: false,
          items: [
            { text: "Free to Use", link: "/guide/free-to-use" },
            { text: "Teams Using GPC", link: "/users/" },
            { text: "Glossary", link: "/glossary/" },
            { text: "FAQ", link: "/guide/faq" },
          ],
        },
      ],

      "/commands/": [
        {
          text: si(ICONS.terminal, "Commands"),
          items: [{ text: "Overview", link: "/commands/" }],
        },
        {
          text: si(ICONS.layers, "Core Workflow"),
          collapsed: false,
          items: [
            { text: "status", link: "/commands/status" },
            { text: "publish / validate", link: "/commands/publish" },
            { text: "releases", link: "/commands/releases" },
            { text: "tracks", link: "/commands/tracks" },
            { text: "listings", link: "/commands/listings" },
          ],
        },
        {
          text: si(ICONS.activity, "Monitoring"),
          collapsed: false,
          items: [
            { text: "watch", link: "/commands/watch" },
            { text: "reviews", link: "/commands/reviews" },
            { text: "vitals", link: "/commands/vitals" },
            { text: "anomalies", link: "/commands/anomalies" },
          ],
        },
        {
          text: si(ICONS.dollar, "Monetization"),
          collapsed: false,
          items: [
            { text: "subscriptions", link: "/commands/subscriptions" },
            {
              text: "one-time-products",
              link: "/commands/one-time-products",
            },
            { text: "purchase-options", link: "/commands/purchase-options" },
            { text: "iap (legacy)", link: "/commands/iap" },
            { text: "purchases", link: "/commands/purchases" },
            { text: "pricing", link: "/commands/pricing" },
            { text: "rtdn", link: "/commands/rtdn" },
          ],
        },
        {
          text: si(ICONS.users, "Reporting & Team"),
          collapsed: false,
          items: [
            { text: "reports", link: "/commands/reports" },
            { text: "testers", link: "/commands/testers" },
            { text: "users", link: "/commands/users" },
            { text: "grants", link: "/commands/grants" },
          ],
        },
        {
          text: si(ICONS.pkg, "Distribution"),
          collapsed: false,
          items: [
            { text: "bundle", link: "/commands/bundle" },
            { text: "bundles", link: "/commands/bundles" },
            { text: "internal-sharing", link: "/commands/internal-sharing" },
            { text: "generated-apks", link: "/commands/generated-apks" },
            { text: "system-apks", link: "/commands/system-apks" },
            { text: "device-tiers", link: "/commands/device-tiers" },
            { text: "enterprise", link: "/commands/enterprise" },
            { text: "app-signing", link: "/commands/app-signing" },
            { text: "games", link: "/commands/games" },
          ],
        },
        {
          text: si(ICONS.shieldCheck, "Compliance & Recovery"),
          collapsed: false,
          items: [
            { text: "preflight", link: "/commands/preflight" },
            { text: "data-safety", link: "/commands/data-safety" },
            { text: "verify", link: "/commands/verify" },
            { text: "recovery", link: "/commands/recovery" },
            {
              text: "external-transactions",
              link: "/commands/external-transactions",
            },
          ],
        },
        {
          text: si(ICONS.cpu, "Automation"),
          collapsed: false,
          items: [
            { text: "train", link: "/commands/train" },
            { text: "quota", link: "/commands/quota" },
          ],
        },
        {
          text: si(ICONS.settings, "Setup & Config"),
          collapsed: false,
          items: [
            { text: "setup", link: "/commands/setup" },
            { text: "auth", link: "/commands/auth" },
            { text: "apps", link: "/commands/apps" },
            { text: "config", link: "/commands/config" },
            { text: "init", link: "/commands/init" },
          ],
        },
        {
          text: si(ICONS.wrench, "Tools"),
          collapsed: false,
          items: [
            { text: "diff", link: "/commands/diff" },
            { text: "changelog", link: "/commands/changelog" },
            {
              text: "doctor / completion",
              link: "/commands/utility",
            },
            { text: "docs", link: "/commands/docs" },
          ],
        },
        {
          text: si(ICONS.plug, "Extensibility"),
          collapsed: false,
          items: [
            { text: "plugins", link: "/commands/plugins" },
            { text: "install-skills", link: "/commands/install-skills" },
            { text: "migrate", link: "/commands/migrate" },
          ],
        },
      ],

      "/ci-cd/": [
        {
          text: si(ICONS.gitBranch, "CI/CD Integration"),
          items: [
            { text: "Overview", link: "/ci-cd/" },
            { text: "GitHub Actions", link: "/ci-cd/github-actions" },
            { text: "GitLab CI", link: "/ci-cd/gitlab-ci" },
            { text: "Bitbucket Pipelines", link: "/ci-cd/bitbucket" },
            { text: "CircleCI", link: "/ci-cd/circleci" },
            { text: "Vitals Quality Gates", link: "/ci-cd/vitals-gates" },
          ],
        },
      ],

      "/advanced/": [
        {
          text: si(ICONS.layout, "Internals"),
          items: [
            { text: "Architecture", link: "/advanced/architecture" },
            { text: "Conventions", link: "/advanced/conventions" },
          ],
        },
        {
          text: si(ICONS.plug, "Extend"),
          items: [
            { text: "Plugin Development", link: "/advanced/plugins" },
            { text: "SDK Usage", link: "/advanced/sdk-usage" },
            { text: "Agent Skills", link: "/advanced/skills" },
          ],
        },
        {
          text: si(ICONS.wrench, "Operations"),
          items: [
            { text: "Security", link: "/advanced/security" },
            { text: "Error Codes", link: "/advanced/error-codes" },
            { text: "Troubleshooting", link: "/advanced/troubleshooting" },
          ],
        },
      ],

      "/reference/": [
        {
          text: si(ICONS.book, "Specifications"),
          items: [
            { text: "Environment Variables", link: "/reference/environment-variables" },
            { text: "Exit Codes", link: "/reference/exit-codes" },
            { text: "JSON Output Contract", link: "/reference/json-contract" },
            { text: "Versioning and Stability", link: "/reference/stability" },
            { text: "API Coverage Map", link: "/reference/api-coverage" },
            { text: "API Deprecations", link: "/reference/deprecations" },
            { text: "Rate Limits", link: "/reference/rate-limits" },
            { text: "Play API Quirks", link: "/reference/play-api-quirks" },
            { text: "Changelog", link: "/reference/changelog" },
          ],
        },
        {
          text: si(ICONS.wrench, "Operations"),
          collapsed: false,
          items: [
            { text: "Error Codes", link: "/advanced/error-codes" },
            { text: "Troubleshooting", link: "/advanced/troubleshooting" },
            { text: "Security", link: "/advanced/security" },
          ],
        },
        {
          text: si(ICONS.layout, "Internals"),
          collapsed: false,
          items: [
            { text: "Architecture", link: "/advanced/architecture" },
            { text: "Conventions", link: "/advanced/conventions" },
          ],
        },
        {
          text: si(ICONS.plug, "Extend"),
          collapsed: false,
          items: [
            { text: "Plugin Development", link: "/advanced/plugins" },
            { text: "SDK Usage", link: "/advanced/sdk-usage" },
            { text: "Agent Skills", link: "/advanced/skills" },
          ],
        },
        {
          text: si(ICONS.activity, "Comparisons"),
          collapsed: false,
          items: [
            { text: "Compare All Tools", link: "/alternatives/" },
            { text: "GPC vs Fastlane", link: "/alternatives/fastlane" },
            { text: "GPC vs gradle-play-publisher", link: "/alternatives/gradle-play-publisher" },
            { text: "Release Automation", link: "/alternatives/android-release-automation" },
          ],
        },
      ],

      "/blog/": [
        {
          text: si(ICONS.bookOpen, "Blog"),
          items: [
            { text: "All Posts", link: "/blog/" },
            ...readBlogPosts().map((p) => ({ text: p.title, link: `/blog/${p.slug}` })),
          ],
        },
      ],

      "/migration/": [
        {
          text: si(ICONS.arrowRight, "Switching to GPC"),
          items: [
            { text: "From Fastlane", link: "/migration/from-fastlane" },
            { text: "From Console UI", link: "/migration/from-console-ui" },
          ],
        },
        {
          text: si(ICONS.book, "Related"),
          items: [
            { text: "GPC vs Fastlane", link: "/alternatives/fastlane" },
            { text: "Compare All Tools", link: "/alternatives/" },
            { text: "Guide", link: "/guide/" },
          ],
        },
      ],

      "/alternatives/": [
        {
          text: si(ICONS.activity, "Comparisons"),
          items: [
            { text: "Compare All Tools", link: "/alternatives/" },
            { text: "GPC vs Fastlane", link: "/alternatives/fastlane" },
            {
              text: "GPC vs gradle-play-publisher",
              link: "/alternatives/gradle-play-publisher",
            },
            {
              text: "Release Automation",
              link: "/alternatives/android-release-automation",
            },
          ],
        },
        {
          text: si(ICONS.arrowRight, "Migration Guides"),
          items: [
            { text: "From Fastlane", link: "/migration/from-fastlane" },
            { text: "From Console UI", link: "/migration/from-console-ui" },
          ],
        },
      ],

      "/glossary/": [
        {
          text: si(ICONS.book, "Glossary"),
          items: [
            { text: "Overview", link: "/glossary/" },
            { text: "AAB", link: "/glossary/aab" },
            { text: "APK", link: "/glossary/apk" },
            { text: "ANR", link: "/glossary/anr" },
            { text: "Google Play Vitals", link: "/glossary/google-play-vitals" },
            { text: "Staged Rollout", link: "/glossary/staged-rollout" },
            { text: "Service Account", link: "/glossary/play-service-account" },
            {
              text: "Managed Google Play",
              link: "/glossary/managed-google-play",
            },
            {
              text: "Custom App Publishing",
              link: "/glossary/play-custom-app-publishing",
            },
            { text: "Edit Lifecycle", link: "/glossary/play-edit-lifecycle" },
            {
              text: "Fastlane Metadata Format",
              link: "/glossary/fastlane-metadata-format",
            },
          ],
        },
      ],

      "/users/": [
        {
          text: si(ICONS.users, "Community"),
          items: [{ text: "Teams Using GPC", link: "/users/" }],
        },
        {
          text: si(ICONS.book, "Resources"),
          items: [
            { text: "Free to Use", link: "/guide/free-to-use" },
            { text: "FAQ", link: "/guide/faq" },
            { text: "Guide", link: "/guide/" },
          ],
        },
      ],
    },

    socialLinks: [
      // Shown below 1024px; wider screens show the GitHub star button (GitHubStars.vue) instead.
      { icon: "github", link: "https://github.com/yasserstudio/gpc" },
      { icon: "linkedin", link: "https://www.linkedin.com/in/yasserberrehail/" },
      { icon: "x", link: "https://x.com/yassersstudio" },
      {
        icon: {
          svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2m0 4-8 5-8-5V6l8 5 8-5z"/></svg>',
        },
        link: "mailto:support@yasser.studio",
        ariaLabel: "Email support@yasser.studio",
      },
    ],

    editLink: {
      pattern: "https://github.com/yasserstudio/gpc/edit/main/apps/docs/:path",
      text: "Edit this page on GitHub",
    },

    search: {
      provider: "local",
    },

    footer: {
      message:
        'Made by <a href="https://yasser.studio" target="_blank"><img src="/gpc/yasser-studio-logo.svg" alt="Yasser\'s Studio" class="yasser-logo yasser-logo-light" style="display:inline-block;max-height:21px;vertical-align:sub;margin:0 4px"><img src="/gpc/yasser-studio-logo-white.svg" alt="" aria-hidden="true" class="yasser-logo yasser-logo-dark" style="display:none;max-height:21px;vertical-align:sub;margin:0 4px"></a> · Free to use. <a href="https://github.com/yasserstudio/gpc" target="_blank" rel="noopener noreferrer">Code on GitHub</a>.',
      copyright: "Not affiliated with Google LLC. Google Play is a trademark of Google LLC.",
    },
  },
});
