import type { RateLimiter } from "./rate-limiter.js";

export interface RetryLogEntry {
  attempt: number;
  method: string;
  path: string;
  status?: number;
  error: string;
  delayMs: number;
  timestamp: string;
}

export interface ApiRequestEvent {
  method: string;
  path: string;
  startedAt: Date;
}

export interface ApiResponseEvent {
  status: number;
  durationMs: number;
  ok: boolean;
}

export interface ApiLifecycleHooks {
  beforeRequest?(event: ApiRequestEvent): void | Promise<void>;
  afterResponse?(event: ApiRequestEvent, response: ApiResponseEvent): void | Promise<void>;
}

export interface ApiClientOptions {
  auth: {
    getAccessToken(): Promise<string>;
  };
  maxRetries?: number;
  timeout?: number;
  uploadTimeout?: number;
  baseDelay?: number;
  maxDelay?: number;
  rateLimitPerSecond?: number;
  baseUrl?: string;
  rateLimiter?: RateLimiter;
  onRetry?: (entry: RetryLogEntry) => void;
  lifecycleHooks?: ApiLifecycleHooks;
}

export interface ApiResponse<T> {
  data: T;
  status: number;
}

export interface PagedResponse<T> {
  items: T[];
  nextPageToken?: string;
}

// Google Play API types

export interface AppDetails {
  defaultLanguage: string;
  contactEmail?: string;
  contactPhone?: string;
  contactWebsite?: string;
}

export interface AppEdit {
  id: string;
  expiryTimeSeconds: string;
}

export type ChangesInReviewBehavior = "CANCEL_IN_REVIEW_AND_SUBMIT" | "ERROR_IF_IN_REVIEW";

export interface EditCommitOptions {
  changesNotSentForReview?: boolean;
  changesInReviewBehavior?: ChangesInReviewBehavior;
}

export type DeobfuscationFileType = "proguard" | "nativeCode";

export type ProductUpdateLatencyTolerance =
  | "PRODUCT_UPDATE_LATENCY_TOLERANCE_UNSPECIFIED"
  | "PRODUCT_UPDATE_LATENCY_TOLERANCE_LATENCY_SENSITIVE"
  | "PRODUCT_UPDATE_LATENCY_TOLERANCE_LATENCY_TOLERANT";

export interface MutationOptions {
  allowMissing?: boolean;
  latencyTolerance?: ProductUpdateLatencyTolerance;
}

export interface ExpansionFile {
  referencesVersion?: number;
  fileSize?: string;
}

export type ExpansionFileType = "main" | "patch";

export interface Track {
  track: string;
  releases: Release[];
}

export interface Release {
  name?: string;
  versionCodes: string[];
  status: ReleaseStatus;
  userFraction?: number;
  releaseNotes?: ReleaseNote[];
  inAppUpdatePriority?: number;
  countryTargeting?: {
    countries: string[];
    includeRestOfWorld: boolean;
  };
}

export type ReleaseStatus = "completed" | "draft" | "halted" | "inProgress";

export interface ReleaseNote {
  language: string;
  text: string;
}

export interface Bundle {
  versionCode: number;
  sha1: string;
  sha256: string;
}

export interface Listing {
  language: string;
  title: string;
  shortDescription: string;
  fullDescription: string;
  video?: string;
}

export interface Review {
  reviewId: string;
  authorName: string;
  comments: ReviewComment[];
}

export interface ReviewComment {
  userComment?: UserComment;
  developerComment?: DeveloperComment;
}

export interface Timestamp {
  seconds: string;
  nanos?: number;
}

export interface DeviceMetadata {
  productName?: string;
  manufacturer?: string;
  deviceClass?: string;
  screenWidthPx?: number;
  screenHeightPx?: number;
  nativePlatform?: string;
  screenDensityDpi?: number;
  glEsVersion?: number;
  cpuModel?: string;
  cpuMake?: string;
  ramMb?: number;
}

export interface UserComment {
  text: string;
  lastModified: Timestamp;
  starRating: number;
  device?: string;
  androidOsVersion?: number;
  appVersionCode?: number;
  appVersionName?: string;
  thumbsUpCount?: number;
  thumbsDownCount?: number;
  reviewerLanguage?: string;
  originalText?: string;
  deviceMetadata?: DeviceMetadata;
}

export interface DeveloperComment {
  text: string;
  lastModified: Timestamp;
}

export interface TrackListResponse {
  tracks: Track[];
}

export interface BundleListResponse {
  bundles: Bundle[];
}

export interface UploadResponse {
  bundle?: Bundle;
  apk?: ApkInfo;
}

export interface ApkInfo {
  versionCode: number;
  binary: { sha1: string; sha256: string };
}

export interface ApksListResponse {
  apks: ApkInfo[];
  kind?: string;
}

export interface DeobfuscationFile {
  symbolType: DeobfuscationFileType;
}

export interface DeobfuscationUploadResponse {
  deobfuscationFile: DeobfuscationFile;
}

export interface ListingsListResponse {
  listings: Listing[];
  /** The kind of this response ("androidpublisher#listingsListResponse"). */
  kind?: string;
}

export type ImageType =
  | "phoneScreenshots"
  | "sevenInchScreenshots"
  | "tenInchScreenshots"
  | "tvScreenshots"
  | "wearScreenshots"
  | "icon"
  | "featureGraphic"
  | "tvBanner";

export interface Image {
  id: string;
  url: string;
  sha1: string;
  sha256: string;
}

export interface ImagesListResponse {
  images: Image[];
}

export interface ImageUploadResponse {
  image: Image;
}

export interface ImagesDeleteAllResponse {
  deleted: Image[];
}

export interface CountryAvailability {
  countryTargeting: {
    countries: string[];
    includeRestOfWorld: boolean;
  };
}

// --- Reviews ---

export interface ReviewsListResponse {
  reviews: Review[];
  tokenPagination?: TokenPagination;
  /** Information about the current page. */
  pageInfo?: PageInfo;
}

export interface TokenPagination {
  nextPageToken?: string;
  previousPageToken?: string;
}

/** Describes the page returned by a list operation that supports paging. */
export interface PageInfo {
  /** Total number of results available on the backend. */
  totalResults?: number;
  /** Maximum number of results returned in one page. */
  resultPerPage?: number;
  /** Index of the first result returned in the current page. */
  startIndex?: number;
}

export interface ReviewReplyRequest {
  replyText: string;
}

export interface ReviewReplyResponse {
  result: {
    replyText: string;
    lastEdited: { seconds: string };
  };
}

export interface ReviewsListOptions {
  token?: string;
  maxResults?: number;
  startIndex?: number;
  translationLanguage?: string;
}

// --- Reporting API (Vitals) ---

export type VitalsMetricSet =
  | "crashRateMetricSet"
  | "anrRateMetricSet"
  | "excessiveWakeupRateMetricSet"
  | "stuckBackgroundWakelockRateMetricSet"
  | "lmkRateMetricSet"
  | "anonRssAndSwapMemoryUsageMetricSet"
  | "bitmapMemoryUsageMetricSet"
  | "slowStartRateMetricSet"
  | "slowRenderingRateMetricSet"
  | "errorCountMetricSet";

export type ReportingDimension =
  | "apiLevel"
  | "versionCode"
  | "deviceModel"
  | "deviceType"
  | "countryCode"
  | "deviceRamBucket"
  | "deviceSocName"
  | "deviceSocMake"
  | "deviceSocModel"
  | "deviceCpuMakeModel"
  | "deviceCpuMake"
  | "deviceCpuModel"
  | "deviceGpuMake"
  | "deviceGpuModel"
  | "deviceGpuVersion"
  | "deviceGlEsVersion"
  | "deviceVulkanVersion"
  | "deviceOpenGlVersion"
  | "deviceBrand"
  | "deviceScreenSize"
  | "deviceScreenDpi"
  | "processName"
  | "appState"
  | "startType"
  | "reportType";

export type ReportingAggregation = "DAILY" | "HOURLY";

export interface MetricSetQuery {
  metrics: string[];
  dimensions?: ReportingDimension[];
  timelineSpec?: {
    aggregationPeriod: ReportingAggregation;
    startTime?: { year: number; month: number; day: number };
    endTime?: { year: number; month: number; day: number };
  };
  filter?: string;
  pageSize?: number;
  pageToken?: string;
}

export interface MetricSetResponse {
  rows: MetricRow[];
  nextPageToken?: string;
}

export interface MetricRow {
  dimensions?: Record<string, { stringValue?: string; int64Value?: string }>;
  metrics: Record<
    string,
    {
      decimalValue?: { value: string };
      decimalValueConfidenceInterval?: {
        lowerBound?: { value: string };
        upperBound?: { value: string };
      };
    }
  >;
  startTime?: { year: number; month: number; day: number };
  endTime?: { year: number; month: number; day: number };
}

export interface Anomaly {
  name: string;
  metricSet: string;
  timelineSpec: { aggregationPeriod: string };
  dimensions: Record<string, { stringValue?: string; int64Value?: string }>[];
  metric: Record<string, { decimalValue?: { value: string } }>;
}

export interface AnomalyDetectionResponse {
  anomalies: Anomaly[];
}

export interface FreshnessResponse {
  name: string;
  freshnessInfo: {
    freshnesses: Array<{
      aggregationPeriod: ReportingAggregation;
      latestEndTime: {
        year: number;
        month: number;
        day: number;
        hours?: number;
        timeZone?: { id: string };
      };
    }>;
  };
}

export interface ErrorIssue {
  name: string;
  type: string;
  errorReportCount: string;
  distinctUsers: string;
  cause: string;
  location: string;
  firstAppVersion?: { versionCode: string };
  lastAppVersion?: { versionCode: string };
  firstOsVersion?: { apiLevel: string };
  lastOsVersion?: { apiLevel: string };
}

export interface ErrorIssuesResponse {
  errorIssues: ErrorIssue[];
  nextPageToken?: string;
}

export interface ErrorReport {
  name: string;
  type: string;
  reportText: string;
  issue: string;
  deviceModel?: { deviceId: string; marketName: string; deviceMarketingName: string };
  osVersion?: { apiLevel: string };
  appVersion?: { versionCode: string };
}

export interface ErrorReportsResponse {
  errorReports: ErrorReport[];
  nextPageToken?: string;
}

// --- Monetization ---

export interface Money {
  currencyCode: string;
  units?: string;
  nanos?: number;
}

export interface Price {
  priceMicros: string;
  currency: string;
}

export interface RegionalBasePlanConfig {
  regionCode: string;
  price: Money;
  newSubscriberAvailability?: boolean;
}

export type BasePlanState = "STATE_UNSPECIFIED" | "ACTIVE" | "INACTIVE" | "DRAFT";

export interface BasePlan {
  basePlanId: string;
  state?: BasePlanState;
  autoRenewingBasePlanType?: {
    billingPeriodDuration?: string;
    gracePeriodDuration?: string;
    accountHoldDuration?: string;
    prorationMode?: string;
    resubscribeState?: string;
    legacyCompatible?: boolean;
    legacyCompatibleSubscriptionOfferId?: string;
  };
  prepaidBasePlanType?: {
    billingPeriodDuration?: string;
    timeExtension?: string;
  };
  installmentsBasePlanType?: {
    billingPeriodDuration?: string;
    committedPaymentsCount?: number;
    renewalType?: string;
    gracePeriodDuration?: string;
    accountHoldDuration?: string;
    resubscribeState?: string;
    prorationMode?: string;
  };
  regionalConfigs?: RegionalBasePlanConfig[];
  otherRegionsConfig?: {
    usdPrice?: Money;
    eurPrice?: Money;
    newSubscriberAvailability?: boolean;
  };
  offerTags?: { tag: string }[];
  /** The base plan a plan transition moves subscribers to (rev 20261119). */
  transitionTargetConfig?: TransitionTargetConfig;
}

/** Configuration for a transition target base plan (rev 20261119). */
export interface TransitionTargetConfig {
  /** Required. The subscription the target base plan belongs to. */
  productId: string;
  /** Required. The target base plan. */
  basePlanId: string;
}

export interface SubscriptionListing {
  languageCode: string;
  title: string;
  description?: string;
  benefits?: string[];
}

export interface Subscription {
  productId: string;
  packageName: string;
  listings?: SubscriptionListing[];
  basePlans?: BasePlan[];
  taxAndComplianceSettings?: Record<string, unknown>;
  restrictedPaymentCountries?: { countryCodes?: string[] };
}

export interface SubscriptionsListResponse {
  subscriptions: Subscription[];
  nextPageToken?: string;
}

export interface BasePlanMigratePricesRequest {
  regionalPriceMigrations: {
    regionCode: string;
    oldestAllowedPriceVersionTime?: string;
    priceIncreaseType?: string;
  }[];
  regionsVersion?: { version?: string };
  latencyTolerance?: ProductUpdateLatencyTolerance;
}

export interface BatchMigratePricesRequest {
  requests: {
    packageName: string;
    productId: string;
    basePlanId: string;
    regionalPriceMigrations: {
      regionCode: string;
      oldestAllowedPriceVersionTime?: string;
      priceIncreaseType?: string;
    }[];
    regionsVersion?: { version?: string };
    latencyTolerance?: ProductUpdateLatencyTolerance;
  }[];
}

export interface BatchMigratePricesResponse {
  responses: {
    subscription?: Subscription;
  }[];
}

export interface SubscriptionOfferPhase {
  recurrenceCount: number;
  duration: string;
  regionalConfigs: {
    regionCode: string;
    price?: Money;
    absoluteDiscount?: Money;
    relativeDiscount?: number;
    free?: Record<string, never>;
  }[];
  otherRegionsConfig?: {
    otherRegionsPrices?: Money;
    relativeDiscount?: number;
    absoluteDiscounts?: Money;
    free?: Record<string, never>;
  };
}

export interface SubscriptionOfferTargeting {
  acquisitionRule?: {
    scope?: { specificSubscriptionInApp?: boolean; anySubscriptionInApp?: boolean };
  };
  upgradeRule?: {
    oncePerUser?: boolean;
    scope?: { specificSubscriptionInApp?: boolean; anySubscriptionInApp?: boolean };
    billingPeriodDuration?: string;
  };
  /** Cohort retention offer: every subscriber meeting the rule is eligible. */
  retentionRule?: RetentionTargetingRule;
  /** Per-user retention offer: only purchases targeted via activateOfferTargeting. */
  retentionPerUserRule?: RetentionPerUserTargetingRule;
}

/** Eligibility for a cohort retention offer (rev 20261119). Durations are `P<n>D` only. */
export interface RetentionTargetingRule {
  /** Must be `{ thisSubscription: {} }` for retention offers. */
  scope?: { thisSubscription?: Record<string, never> };
  /** Minimum paid time, `P0D`..`P1826D`. Required. */
  minDuration?: string;
  /** Defaults to false. */
  allowMultipleClaims?: boolean;
  /** `P1D`..`P1826D`; required when allowMultipleClaims is true, forbidden otherwise. */
  minOfferCooldownDuration?: string;
}

/** Per-user retention targeting carries no fields: `{}`. */
export type RetentionPerUserTargetingRule = Record<string, never>;

export interface SubscriptionOffer {
  packageName?: string;
  productId: string;
  basePlanId: string;
  offerId: string;
  state?: BasePlanState;
  offerTags?: { tag: string }[];
  phases: SubscriptionOfferPhase[];
  targeting?: SubscriptionOfferTargeting;
  regionalConfigs?: {
    regionCode: string;
    newSubscriberAvailability?: boolean;
  }[];
  otherRegionsConfig?: {
    otherRegionsNewSubscriberAvailability?: boolean;
  };
  /** RFC 3339. When the offer becomes available; does not activate it. */
  startTime?: string;
  /** RFC 3339. When the offer stops being available; must be in the future and after startTime. */
  endTime?: string;
}

export interface OffersListResponse {
  subscriptionOffers: SubscriptionOffer[];
  nextPageToken?: string;
}

export interface InAppProductListing {
  title: string;
  description: string;
  benefits?: string[];
}

export type InAppProductStatus = "statusUnspecified" | "active" | "inactive";
export type InAppProductPurchaseType = "purchaseTypeUnspecified" | "managedUser" | "subscription";

export interface InAppProduct {
  sku: string;
  status?: InAppProductStatus;
  purchaseType?: InAppProductPurchaseType;
  defaultPrice?: Price;
  prices?: Record<string, Price>;
  listings?: Record<string, InAppProductListing>;
  defaultLanguage?: string;
  packageName?: string;
  subscriptionPeriod?: string;
  trialPeriod?: string;
  gracePeriod?: string;
  managedProductTaxesAndComplianceSettings?: {
    eeaWithdrawalRightType?: string;
    taxRateInfoByRegionCode?: Record<string, RegionalTaxRateInfo>;
    isTokenizedDigitalAsset?: boolean;
    productTaxCategoryCode?: string;
  };
  subscriptionTaxesAndComplianceSettings?: {
    eeaWithdrawalRightType?: string;
    taxRateInfoByRegionCode?: Record<string, RegionalTaxRateInfo>;
    isTokenizedDigitalAsset?: boolean;
  };
}

export interface InAppProductsListResponse {
  inappproduct: InAppProduct[];
  tokenPagination?: TokenPagination;
}

export interface ProductPurchase {
  kind?: string;
  purchaseState: number;
  consumptionState: number;
  purchaseTimeMillis: string;
  orderId: string;
  acknowledgementState: number;
  regionCode?: string;
  developerPayload?: string;
  purchaseType?: number;
  purchaseToken?: string;
  productId?: string;
  quantity?: number;
  obfuscatedExternalAccountId?: string;
  obfuscatedExternalProfileId?: string;
  refundableQuantity?: number;
}

export type SubscriptionState =
  | "SUBSCRIPTION_STATE_UNSPECIFIED"
  | "SUBSCRIPTION_STATE_PENDING"
  | "SUBSCRIPTION_STATE_ACTIVE"
  | "SUBSCRIPTION_STATE_PAUSED"
  | "SUBSCRIPTION_STATE_IN_GRACE_PERIOD"
  | "SUBSCRIPTION_STATE_ON_HOLD"
  | "SUBSCRIPTION_STATE_CANCELED"
  | "SUBSCRIPTION_STATE_EXPIRED"
  | "SUBSCRIPTION_STATE_PENDING_PURCHASE_CANCELED";

export interface ExternalAccountIdentifiers {
  externalAccountId?: string;
  obfuscatedExternalAccountId?: string;
  obfuscatedExternalProfileId?: string;
}

export interface SubscriptionPurchaseV2 {
  kind: string;
  regionCode?: string;
  lineItems: SubscriptionPurchaseLineItem[];
  startTime?: string;
  subscriptionState: SubscriptionState;
  /** @deprecated Use lineItems[].latestSuccessfulOrderId instead. */
  latestOrderId?: string;
  acknowledgementState?: string;
  linkedPurchaseToken?: string;
  etag?: string;
  /** Out-of-app purchase context (e.g. expired purchase re-signup). */
  outOfAppPurchaseContext?: {
    expiredPurchaseToken?: string;
    expiredExternalAccountIdentifiers?: ExternalAccountIdentifiers;
  };
  /** Cancellation details: reason, survey result, time. */
  canceledStateContext?: {
    userInitiatedCancellation?: {
      cancelTime?: string;
      cancelSurveyResult?: { reason?: number; reasonUserInput?: string };
    };
    systemInitiatedCancellation?: Record<string, unknown>;
    developerInitiatedCancellation?: Record<string, unknown>;
    replacementCancellation?: Record<string, unknown>;
  };
  testPurchase?: Record<string, unknown>;
  signupPromotion?: {
    oneTimeCode?: { amount?: Money };
    vanityCode?: { promotionCode?: string };
  };
  externalAccountIdentifiers?: ExternalAccountIdentifiers;
  pausedStateContext?: { autoResumeTime?: string };
  /** On-hold details when payment declines at renewal. (May 2026) */
  onHoldStateContext?: {
    renewalDeclined?: { pendingOrderId?: string };
  };
  /** Grace period details during retry window after payment decline. (May 2026) */
  inGracePeriodStateContext?: {
    renewalDeclined?: { pendingOrderId?: string };
  };
  subscribeWithGoogleInfo?: {
    profileName?: string;
    emailAddress?: string;
    givenName?: string;
    familyName?: string;
    profileId?: string;
  };
}

/** State of a scheduled plan transition (TransitionInfo.transitionState, rev 20261119). */
export type TransitionState =
  "TRANSITION_STATE_UNSPECIFIED" | "SCHEDULED" | "IN_PROGRESS" | "COMPLETED" | "CANCELED";

/** Information related to a scheduled plan transition. */
export interface TransitionInfo {
  /** Output only. */
  transitionState?: TransitionState;
  /** Subject to change (to a later time) when renewal shifts, e.g. pause or account hold. */
  expectedTransitionTime?: string;
  /** The default base plan price the plan will transition to. */
  price?: Money;
}

/**
 * The plan an auto-renewing item will transition to, e.g. after the subscriber
 * accepts a retention offer. Only the latest transition is reported.
 */
export interface PlanTransitionDetails {
  productId?: string;
  basePlanId?: string;
  /** Only present when the target is a discounted offer. */
  offerId?: string;
  /** Present only once a transition has been scheduled. */
  transitionInfo?: TransitionInfo;
}

/** A per-user retention offer targeted at this line item via activateOfferTargeting. */
export interface DeveloperTargetedOffer {
  offerId?: string;
  /** RFC 3339; updated on each activate call. */
  activateTime?: string;
}

/** Body of purchases.subscriptionsv2.activateOfferTargeting. */
export interface ActivateOfferTargetingRequest {
  offerId: string;
}

/** Body of purchases.subscriptionsv2.deactivateOfferTargeting. */
export interface DeactivateOfferTargetingRequest {
  offerId: string;
}

export interface SubscriptionPurchaseLineItem {
  productId: string;
  expiryTime?: string;
  autoRenewingPlan?: {
    autoRenewEnabled?: boolean;
    recurringPrice?: Money;
    priceChangeDetails?: {
      newPrice?: Money;
      priceChangeState?: string;
      expectedNewPriceChargeTime?: string;
    };
    priceStepUpConsentDetails?: {
      consentStatus?: string;
      lastConsentTime?: string;
    };
    installmentDetails?: Record<string, unknown>;
    planTransitionDetails?: PlanTransitionDetails;
  };
  prepaidPlan?: { allowExtendAfterTime?: string };
  offerDetails?: { basePlanId?: string; offerId?: string; offerTags?: string[] };
  latestSuccessfulOrderId?: string;
  itemReplacement?: {
    productId?: string;
    offerDetails?: { basePlanId?: string; offerId?: string };
    replacementMode?: string;
  };
  deferredItemReplacement?: { productId?: string; replacementMode?: string };
  /** Per-user retention offers targeted at this line item (rev 20261119). */
  developerTargetedOffers?: DeveloperTargetedOffer[];
  /**
   * Information for deferred item removal. The DeferredItemRemoval schema declares no fields
   * yet (androidpublisher discovery rev 20260826) -- presence signals the pending removal.
   */
  deferredItemRemoval?: Record<string, unknown>;
  signupPromotion?: {
    oneTimeCode?: { amount?: Money };
    vanityCode?: { promotionCode?: string };
  };
  offerPhase?: {
    basePrice?: Record<string, unknown>;
    freeTrial?: Record<string, unknown>;
    introductoryPrice?: Record<string, unknown>;
    proratedPeriod?: Record<string, unknown>;
  };
}

export interface SubscriptionPurchase {
  kind?: string;
  startTimeMillis: string;
  expiryTimeMillis: string;
  autoRenewing: boolean;
  orderId: string;
  paymentState?: number;
  cancelReason?: number;
  autoResumeTimeMillis?: string;
  priceCurrencyCode?: string;
  priceAmountMicros?: string;
  introductoryPriceInfo?: {
    introductoryPriceCurrencyCode?: string;
    introductoryPriceAmountMicros?: string;
    introductoryPricePeriod?: string;
    introductoryPriceCycles?: number;
  };
  countryCode?: string;
  developerPayload?: string;
  userCancellationTimeMillis?: string;
  cancelSurveyResult?: {
    cancelSurveyReason?: number;
    userInputCancelReason?: string;
  };
  linkedPurchaseToken?: string;
  purchaseType?: number;
  priceChange?: {
    newPrice?: Price;
    state?: number;
  };
  profileName?: string;
  emailAddress?: string;
  givenName?: string;
  familyName?: string;
  profileId?: string;
  acknowledgementState?: number;
  externalAccountId?: string;
  promotionType?: number;
  promotionCode?: string;
  obfuscatedExternalAccountId?: string;
  obfuscatedExternalProfileId?: string;
}

export interface SubscriptionDeferRequest {
  deferralInfo: {
    expectedExpiryTimeMillis: string;
    desiredExpiryTimeMillis: string;
  };
}

export interface SubscriptionDeferResponse {
  newExpiryTimeMillis: string;
}

export interface VoidedPurchase {
  kind?: string;
  purchaseToken: string;
  purchaseTimeMillis: string;
  voidedTimeMillis: string;
  orderId: string;
  voidedSource: number;
  voidedReason: number;
  voidedQuantity?: number;
}

export interface VoidedPurchasesListResponse {
  voidedPurchases: VoidedPurchase[];
  tokenPagination?: TokenPagination;
  /** General pagination information. */
  pageInfo?: PageInfo;
}

// --- Orders API (May 2025) ---

export type OrderState =
  | "STATE_UNSPECIFIED"
  | "PENDING"
  | "PROCESSED"
  | "CANCELED"
  | "PENDING_REFUND"
  | "PARTIALLY_REFUNDED"
  | "REFUNDED";

export type SalesChannel =
  | "SALES_CHANNEL_UNSPECIFIED"
  | "IN_APP"
  | "PC_EMULATOR"
  | "NATIVE_PC"
  | "PLAY_STORE"
  | "OUTSIDE_PLAY_STORE";

/** @deprecated Use OfferPhaseDetails instead. Sunset: August 31, 2028. */
export type OfferPhase = "OFFER_PHASE_UNSPECIFIED" | "BASE" | "INTRODUCTORY" | "FREE_TRIAL";

export interface OfferPhaseDetails {
  baseDetails?: Record<string, unknown>;
  freeTrialDetails?: Record<string, unknown>;
  introductoryPriceDetails?: Record<string, unknown>;
  prorationPeriodDetails?: Record<string, unknown>;
}

export interface Order {
  orderId: string;
  state?: OrderState;
  salesChannel?: SalesChannel;
  purchaseToken?: string;
  createTime?: string;
  lastEventTime?: string;
  total?: Money;
  tax?: Money;
  lineItems?: OrderLineItem[];
  buyerAddress?: {
    buyerState?: string;
    buyerCountry?: string;
    buyerPostcode?: string;
  };
  orderDetails?: { taxInclusive?: boolean };
  developerRevenueInBuyerCurrency?: Money;
  orderHistory?: {
    processedEvent?: { eventTime?: string };
    cancellationEvent?: { eventTime?: string };
    refundEvent?: {
      eventTime?: string;
      refundDetails?: { total?: Money; tax?: Money };
      refundReason?: string;
    };
    partialRefundEvents?: Array<{
      createTime?: string;
      processTime?: string;
      state?: string;
      refundDetails?: { total?: Money; tax?: Money };
    }>;
  };
  pointsDetails?: {
    pointsOfferId?: string;
    pointsCouponValue?: Money;
    pointsDiscountRateMicros?: string;
    pointsSpent?: string;
  };
}

export interface OrderLineItem {
  productTitle?: string;
  productId?: string;
  listingPrice?: Money;
  total?: Money;
  tax?: Money;
  oneTimePurchaseDetails?: {
    quantity?: number;
    offerId?: string;
    purchaseOptionId?: string;
  };
  subscriptionDetails?: {
    basePlanId?: string;
    offerId?: string;
    /** @deprecated Use offerPhaseDetails instead. Sunset: August 31, 2028. */
    offerPhase?: OfferPhase;
    offerPhaseDetails?: OfferPhaseDetails;
    servicePeriodStartTime?: string;
    servicePeriodEndTime?: string;
  };
  paidAppDetails?: Record<string, unknown>;
}

export interface BatchGetOrdersResponse {
  orders: Order[];
}

// --- orders.reviewrefund (chargeback review, Aug 2026) ---

/** Developer preference for whether Play should grant a chargeback refund. */
export type RefundPreference = "REFUND_PREFERENCE_UNSPECIFIED" | "DECLINE" | "APPROVE" | "NEUTRAL";

/** Coarse geographic location for where a consumption event happened. */
export interface CoarseLocation {
  /** CLDR region code of the country/region. Required when a location is supplied. */
  regionCode: string;
  administrativeArea?: string;
  locality?: string;
  sublocality?: string;
}

/** An instance where the user consumed or used the purchased item or service. */
export interface ConsumptionUsageEvent {
  /** RFC 3339 timestamp of the consumption. */
  consumptionTime?: string;
  /** Free-form description of the item consumed. Maximum 5,000 characters. */
  consumptionItemDescription?: string;
  obfuscatedAccountId?: string;
  obfuscatedProfileId?: string;
  ipAddress?: string;
  location?: CoarseLocation;
}

export interface OrdersReviewRefundRequest {
  refundPreference: RefundPreference;
  /** Whether a free sample, trial, or functionality info was provided before purchase. */
  sampleContentProvided: boolean;
  /** Token from the PendingRefundReviewNotification RTDN. */
  pendingRefundToken: string;
  /** Percentage consumed, in milliunits. 0–100,000 (45200 = 45.2%). */
  consumptionPercentageMilliunits?: number;
  /** Lists with over 1,000 items are rejected by Google Play. */
  consumptionUsageEvents?: ConsumptionUsageEvent[];
}

// --- ProductPurchaseV2 (Jun 2025) ---

export type ProductPurchaseState =
  "PURCHASE_STATE_UNSPECIFIED" | "PURCHASED" | "CANCELLED" | "PENDING";

export type ProductAcknowledgementState =
  | "ACKNOWLEDGEMENT_STATE_UNSPECIFIED"
  | "ACKNOWLEDGEMENT_STATE_PENDING"
  | "ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED";

export type ProductConsumptionState =
  | "CONSUMPTION_STATE_UNSPECIFIED"
  | "CONSUMPTION_STATE_YET_TO_BE_CONSUMED"
  | "CONSUMPTION_STATE_CONSUMED";

export type ProductFopType = "FOP_TYPE_UNSPECIFIED" | "TEST";

export interface ProductPurchaseV2 {
  kind?: string;
  productLineItem?: ProductPurchaseLineItem[];
  purchaseStateContext?: { purchaseState?: ProductPurchaseState };
  testPurchaseContext?: { fopType?: ProductFopType };
  orderId?: string;
  obfuscatedExternalAccountId?: string;
  obfuscatedExternalProfileId?: string;
  regionCode?: string;
  purchaseCompletionTime?: string;
  acknowledgementState?: ProductAcknowledgementState;
}

export interface ProductPurchaseLineItem {
  productId?: string;
  productOfferDetails?: ProductOfferDetails;
}

export interface ProductOfferDetails {
  offerTags?: string[];
  offerId?: string;
  purchaseOptionId?: string;
  rentOfferDetails?: Record<string, never>;
  preorderOfferDetails?: { preorderReleaseTime?: string };
  offerToken?: string;
  quantity?: number;
  refundableQuantity?: number;
  consumptionState?: ProductConsumptionState;
}

// --- SubscriptionsV2 cancel/defer (Sep 2025 / Jan 2026) ---

/**
 * Request body for purchases.subscriptions.acknowledge.
 * externalAccountId is used to associate a resubscription purchase with a
 * user identifier. (Nov 2025)
 */
export interface AcknowledgeSubscriptionRequest {
  developerPayload?: string;
  externalAccountIds?: {
    obfuscatedAccountId?: string;
    obfuscatedProfileId?: string;
  };
}

export type CancellationType =
  | "CANCELLATION_TYPE_UNSPECIFIED"
  | "USER_REQUESTED_STOP_RENEWALS"
  | "DEVELOPER_REQUESTED_STOP_PAYMENTS";

export interface SubscriptionsV2CancelRequest {
  cancellationContext: {
    cancellationType: CancellationType;
    /** Optional. The cancellation proceeds only if this matches the subscription's current etag (Nov 2026). */
    etag?: string;
  };
}

/**
 * Request body for purchases.subscriptionsv2.cancelPlanTransition (rev 20261119).
 * Cancels a plan transition that is still in progress.
 */
export interface CancelPlanTransitionRequest {
  /** Required. The subscription product whose in-progress transition is cancelled. */
  productId: string;
  /** Optional. The call fails unless this matches the subscription's current etag. */
  etag?: string;
}

/**
 * Request body for purchases.subscriptionsv2.schedulePlanTransition (rev 20261119).
 *
 * The request has no field naming the plan to move to: the target is set on
 * the base plan, in `BasePlan.transitionTargetConfig`. Google requires
 * earliestTransitionEffectiveTime 30 to 397 days after the request, and one
 * transition per purchase. CLI: `gpc purchases subscription schedule-transition`.
 */
export interface SchedulePlanTransitionRequest {
  /** Required. The subscription product the transition is scheduled for. */
  productId: string;
  /** Required. The transition takes effect at the first renewal on or after this time (RFC 3339). */
  earliestTransitionEffectiveTime: string;
  /** Set exactly one of tentativeTransition (can be cancelled) or definiteTransition (cannot). */
  tentativeTransition?: Record<string, never>;
  definiteTransition?: Record<string, never>;
  /** Optional. The call fails unless this matches the subscription's current etag. */
  etag?: string;
}

export interface SchedulePlanTransitionResponse {
  planTransitionDetails?: PlanTransitionDetails;
}

/**
 * Request body for purchases.subscriptionsv2.revoke.
 * revocationContext is a union — exactly one of fullRefund, proratedRefund,
 * or itemBasedRefund should be set. itemBasedRefund targets a single add-on
 * product by productId. (May 2025)
 */
export interface RevokeSubscriptionV2Request {
  revocationContext: {
    fullRefund?: Record<string, never>;
    proratedRefund?: Record<string, never>;
    itemBasedRefund?: { productId: string };
    /** Optional. The revocation proceeds only if this matches the subscription's current etag (Nov 2026). */
    etag?: string;
  };
}

export interface SubscriptionsV2DeferRequest {
  deferralContext: {
    etag: string;
    deferDuration: string;
    validateOnly?: boolean;
  };
}

export interface SubscriptionsV2DeferResponse {
  itemExpiryTimeDetails: { productId: string; expiryTime: string }[];
}

export interface ConvertRegionPricesRequest {
  price: Money;
  productTaxCategoryCode?: string;
}

export interface ConvertedRegionPrice {
  regionCode: string;
  price: Money;
  taxAmount: Money;
}

export interface ConvertRegionPricesResponse {
  convertedRegionPrices: Record<string, ConvertedRegionPrice>;
  convertedOtherRegionsPrice?: { usdPrice?: Money; eurPrice?: Money };
  regionVersion?: { version?: string };
}

// --- Reports ---

export type ReportType =
  | "earnings"
  | "sales"
  | "estimated_sales"
  | "installs"
  | "crashes"
  | "ratings"
  | "reviews"
  | "store_performance"
  | "subscriptions"
  | "play_balance";

export type StatsDimension =
  | "country"
  | "language"
  | "os_version"
  | "device"
  | "app_version"
  | "carrier"
  | "traffic_source"
  | "overview";

// --- Users ---

export type DeveloperLevelPermission =
  | "DEVELOPER_LEVEL_PERMISSION_UNSPECIFIED"
  | "CAN_SEE_ALL_APPS"
  | "CAN_VIEW_FINANCIAL_DATA_GLOBAL"
  | "CAN_MANAGE_PERMISSIONS_GLOBAL"
  | "CAN_EDIT_GAMES_GLOBAL"
  | "CAN_PUBLISH_GAMES_GLOBAL"
  | "CAN_REPLY_TO_REVIEWS_GLOBAL"
  | "CAN_MANAGE_PUBLIC_APKS_GLOBAL"
  | "CAN_MANAGE_TRACK_APKS_GLOBAL"
  | "CAN_MANAGE_TRACK_USERS_GLOBAL"
  | "CAN_MANAGE_PUBLIC_LISTING_GLOBAL"
  | "CAN_MANAGE_DRAFT_APPS_GLOBAL"
  | "CAN_CREATE_MANAGED_PLAY_APPS_GLOBAL"
  | "CAN_CHANGE_MANAGED_PLAY_SETTING_GLOBAL"
  | "CAN_MANAGE_ORDERS_GLOBAL"
  | "CAN_MANAGE_APP_CONTENT_GLOBAL"
  | "CAN_VIEW_NON_FINANCIAL_DATA_GLOBAL"
  | "CAN_VIEW_APP_QUALITY_GLOBAL"
  | "CAN_MANAGE_DEEPLINKS_GLOBAL"
  | "CAN_VIEW_CONNECTED_APPS_GLOBAL"
  | "CAN_EDIT_CONNECTED_APPS_GLOBAL";

export type AppLevelPermission =
  | "APP_LEVEL_PERMISSION_UNSPECIFIED"
  | "CAN_ACCESS_APP"
  | "CAN_VIEW_FINANCIAL_DATA"
  | "CAN_MANAGE_PERMISSIONS"
  | "CAN_REPLY_TO_REVIEWS"
  | "CAN_MANAGE_PUBLIC_APKS"
  | "CAN_MANAGE_TRACK_APKS"
  | "CAN_MANAGE_TRACK_USERS"
  | "CAN_MANAGE_PUBLIC_LISTING"
  | "CAN_MANAGE_DRAFT_APPS"
  | "CAN_MANAGE_ORDERS"
  | "CAN_MANAGE_APP_CONTENT"
  | "CAN_VIEW_NON_FINANCIAL_DATA"
  | "CAN_VIEW_APP_QUALITY"
  | "CAN_MANAGE_DEEPLINKS";

/** @deprecated Use DeveloperLevelPermission instead */
export type DeveloperPermission = DeveloperLevelPermission;

export interface Grant {
  name?: string;
  packageName: string;
  appLevelPermissions: AppLevelPermission[];
}

export interface User {
  email: string;
  name?: string;
  developerAccountPermissions?: DeveloperLevelPermission[];
  /** @deprecated Use developerAccountPermissions (plural) instead. */
  developerAccountPermission?: DeveloperLevelPermission[];
  grants?: Grant[];
  expirationTime?: string;
  accessState?: string;
  partial?: boolean;
}

export interface UsersListResponse {
  users: User[];
  nextPageToken?: string;
}

// --- App Recovery ---

export interface AppRecoveryAction {
  appRecoveryId?: string;
  status?: string;
  targeting?: {
    versionList?: { versionCodes?: string[] };
    regions?: { regionCode?: string[] };
  };
  remoteInAppUpdateData?: {
    remoteInAppUpdateDataPerBundle?: unknown[];
  };
  createTime?: string;
  deployTime?: string;
  cancelTime?: string;
  lastUpdateTime?: string;
}

export interface AppRecoveriesListResponse {
  recoveryActions: AppRecoveryAction[];
}

export interface AppRecoveryTargeting {
  allUsers?: { inScopeVersionCodes?: string[] };
  androidSdks?: { sdkLevels: string[] };
  regions?: { regionCodes: string[] };
  versionList?: { versionCodes: string[] };
}

export interface CreateAppRecoveryActionRequest {
  remoteInAppUpdateData?: Record<string, unknown>;
  appRecoveryAction?: {
    targeting?: AppRecoveryTargeting;
    status?: string;
  };
}

// --- External Transactions ---

export interface ExternalTransactionAmount {
  priceMicros?: string;
  currency?: string;
}

export interface ExternalTransaction {
  externalTransactionId?: string;
  originalPreTaxAmount?: ExternalTransactionAmount;
  originalTaxAmount?: ExternalTransactionAmount;
  currentPreTaxAmount?: ExternalTransactionAmount;
  currentTaxAmount?: ExternalTransactionAmount;
  testPurchase?: Record<string, unknown>;
  transactionTime?: string;
  createTime?: string;
  transactionState?: string;
  transactionProgramCode?: number;
  userTaxAddress?: { regionCode?: string; administrativeArea?: string };
  packageName?: string;
  oneTimeTransaction?: { externalTransactionToken?: string };
  recurringTransaction?: {
    initialExternalTransactionId?: string;
    externalTransactionToken?: string;
    migratedTransactionProgram?: string;
    externalSubscription?: { subscriptionType?: string };
    otherRecurringProduct?: Record<string, never>;
  };
  externalOfferDetails?: {
    linkType?: string;
    installedAppPackage?: string;
    installedAppCategory?: string;
    appDownloadEventExternalTransactionId?: string;
  };
  /** US external content links program. Separate from `externalOfferDetails`. */
  externalContentLinkDetails?: ExternalContentLinkDetails;
}

export interface ExternalContentLinkDetails {
  linkType?:
    | "EXTERNAL_CONTENT_LINK_TYPE_UNSPECIFIED"
    | "LINK_TO_DIGITAL_CONTENT_OFFER"
    | "LINK_TO_APP_DOWNLOAD";
  /** Package of the downloaded app. Only for app installs. */
  installedAppPackage?: string;
  /** Must match the category given during external app verification. Only for app installs. */
  externalAppCategory?: "EXTERNAL_CONTENT_APP_CATEGORY_UNSPECIFIED" | "APP" | "GAME";
}

export interface ExternalTransactionRefund {
  refundTime?: string;
  partialRefund?: {
    refundId?: string;
    refundPreTaxAmount?: ExternalTransactionAmount;
  };
  fullRefund?: Record<string, never>;
}

// --- Data Safety ---

export interface DataSafetyRequest {
  safetyLabels: string;
}

export type DataSafetyResponse = Record<string, never>;

// --- Testers ---

export interface Testers {
  googleGroups?: string[];
  googleGroupsCount?: number;
}

// --- Device Tiers ---

export interface DeviceGroup {
  name: string;
  deviceSelectors: DeviceSelector[];
}

export interface DeviceSelector {
  deviceRam?: { minBytes?: string; maxBytes?: string };
  includedDeviceIds?: { buildBrand: string; buildDevice: string }[];
  excludedDeviceIds?: { buildBrand: string; buildDevice: string }[];
  requiredSystemFeatures?: { name: string }[];
  forbiddenSystemFeatures?: { name: string }[];
  systemOnChips?: { manufacturer?: string; model?: string }[];
}

export interface DeviceTierConfig {
  deviceTierConfigId: string;
  deviceGroups: DeviceGroup[];
  deviceTierSet?: {
    deviceTiers?: { deviceGroupNames?: string[]; level?: number }[];
  };
  userCountrySets?: { name?: string; countryCodes?: string[] }[];
}

export interface DeviceTierConfigsListResponse {
  deviceTierConfigs: DeviceTierConfig[];
}

// --- Internal App Sharing ---

export interface InternalAppSharingArtifact {
  certificateFingerprint: string;
  downloadUrl: string;
  sha256: string;
}

// --- Generated APKs ---

export interface GeneratedSplitApk {
  downloadId?: string;
  variantId?: number;
  moduleName?: string;
  splitId?: string;
}

export interface GeneratedStandaloneApk {
  downloadId?: string;
  variantId?: number;
}

export interface GeneratedApksPerSigningKey {
  certificateSha256Hash?: string;
  generatedSplitApks?: GeneratedSplitApk[];
  generatedStandaloneApks?: GeneratedStandaloneApk[];
  /**
   * Split APKs without automatic protection. Only present when the app uses automatic
   * protection, in which case `generatedSplitApks` holds the protected variants.
   */
  unprotectedGeneratedSplitApks?: GeneratedSplitApk[];
  /**
   * Standalone APKs without automatic protection. Only present when the app uses automatic
   * protection, in which case `generatedStandaloneApks` holds the protected variants.
   */
  unprotectedGeneratedStandaloneApks?: GeneratedStandaloneApk[];
  generatedUniversalApk?: { downloadId?: string };
  generatedAssetPackSlices?: {
    downloadId?: string;
    moduleName?: string;
    sliceId?: string;
    version?: string;
  }[];
  generatedRecoveryModules?: {
    downloadId?: string;
    recoveryId?: string;
    recoveryStatus?: string;
  }[];
  targetingInfo?: Record<string, unknown>;
}

export interface GeneratedApksListResponse {
  generatedApks?: GeneratedApksPerSigningKey[];
}

// --- Externally Hosted APKs ---

export interface ExternallyHostedApk {
  applicationLabel: string;
  externallyHostedUrl: string;
  fileSha1Base64?: string;
  fileSha256Base64: string;
  fileSize: string;
  iconBase64?: string;
  certificateBase64s: string[];
  maximumSdk?: number;
  minimumSdk: number;
  nativeCodes?: string[];
  packageName: string;
  usesFeatures?: string[];
  usesPermissions?: { name: string; maxSdkVersion?: number }[];
  versionCode: number;
  versionName: string;
}

export interface ExternallyHostedApkResponse {
  externallyHostedApk: ExternallyHostedApk;
}

// --- One-Time Products (OTP) ---

export interface OneTimeProduct {
  packageName: string;
  productId: string;
  listings?: OneTimeProductListing[];
  purchaseOptions?: OneTimeProductPurchaseOption[];
  taxAndComplianceSettings?: TaxAndComplianceSettings;
  restrictedPaymentCountries?: { countryCodes?: string[] };
  offerTags?: { tag: string }[];
  regionsVersion?: { version?: string };
}

export interface OneTimeProductListing {
  languageCode: string;
  title: string;
  description: string;
  benefits?: string[];
}

export interface OneTimeProductPurchaseOption {
  purchaseOptionId?: string;
  state?: BasePlanState;
  buyOption?: {
    legacyCompatible?: boolean;
    multiQuantityEnabled?: boolean;
  };
  rentOption?: {
    rentalPeriod?: string;
    expirationPeriod?: string;
  };
  regionalPricingAndAvailabilityConfigs?: OneTimeProductPurchaseOptionRegionalConfig[];
  newRegionsConfig?: Record<string, unknown>;
  offerTags?: { tag: string }[];
  taxAndComplianceSettings?: TaxAndComplianceSettings;
}

/** Per-region price and availability of a one-time product purchase option. */
export interface OneTimeProductPurchaseOptionRegionalConfig {
  /** ISO 3166-2 region code, e.g. "US". */
  regionCode: string;
  availability?: OneTimeProductAvailability;
  /** Must be in the region's currency. */
  price?: Money;
}

export interface TaxAndComplianceSettings {
  eeaWithdrawalRightType?: "WITHDRAWAL_RIGHT_DIGITAL_CONTENT" | "WITHDRAWAL_RIGHT_SERVICE";
  /**
   * @deprecated Not part of Google's one-time product schema (androidpublisher rev
   * 20261112). Use `regionalTaxConfigs`.
   */
  taxRateInfoByRegionCode?: Record<string, { streamingTaxType?: string; taxTier?: string }>;
  /** Per-region tax configuration for one-time products. */
  regionalTaxConfigs?: RegionalTaxConfig[];
  isTokenizedDigitalAsset?: boolean;
  regionalProductAgeRatingInfos?: Record<string, unknown>;
  productTaxCategoryCode?: string;
}

/** Tax details for one region of a one-time product (androidpublisher `RegionalTaxConfig`). */
export interface RegionalTaxConfig {
  /** Region code, as defined by Unicode CLDR. */
  regionCode?: string;
  /** US communications or amusement tax category, e.g. "STREAMING_TAX_TYPE_TELCO_VIDEO_RENTAL". */
  streamingTaxType?: string;
  /** Reduced tax rate tier, e.g. "TAX_TIER_BOOKS_1". */
  taxTier?: string;
  /** Whether the app contains streaming products, for US state and local sales tax. US only. */
  eligibleForStreamingServiceTaxRate?: boolean;
}

/** Tax details for one region of a subscription or managed product (androidpublisher `RegionalTaxRateInfo`). */
export interface RegionalTaxRateInfo {
  /** US communications or amusement tax category, e.g. "STREAMING_TAX_TYPE_TELCO_VIDEO_RENTAL". */
  streamingTaxType?: string;
  /** Reduced tax rate tier, e.g. "TAX_TIER_BOOKS_1". */
  taxTier?: string;
  /** Whether the app contains streaming products, for US state and local sales tax. US only. */
  eligibleForStreamingServiceTaxRate?: boolean;
}

export type OneTimeOfferState =
  "STATE_UNSPECIFIED" | "DRAFT" | "ACTIVE" | "INACTIVE" | "INACTIVE_PUBLISHED" | "CANCELLED";

export type OneTimeProductAvailability =
  | "AVAILABILITY_UNSPECIFIED"
  | "AVAILABLE"
  | "NO_LONGER_AVAILABLE"
  | "AVAILABLE_IF_RELEASED"
  | "AVAILABLE_FOR_OFFERS_ONLY";

export interface OneTimeOffer {
  packageName: string;
  productId: string;
  purchaseOptionId: string;
  offerId: string;
  state?: OneTimeOfferState;
  regionalPricingAndAvailabilityConfigs?: OneTimeOfferRegionalConfig[];
  offerTags?: Array<{ tag: string }>;
  regionsVersion?: { version: string };
  /** An offer has exactly one of preOrderOffer, discountedOffer or gameRewardOffer. */
  preOrderOffer?: {
    startTime: string;
    endTime: string;
    releaseTime: string;
    priceChangeBehavior:
      | "PRE_ORDER_PRICE_CHANGE_BEHAVIOR_TWO_POINT_LOWEST"
      | "PRE_ORDER_PRICE_CHANGE_BEHAVIOR_NEW_ORDERS_ONLY";
  };
  /** redemptionLimit: "0" or unset is unlimited. */
  discountedOffer?: { startTime?: string; endTime?: string; redemptionLimit?: string };
  /** Play Games Rewards offer. redemptionLimit: "0" or unset is unlimited, otherwise "1"-"50". */
  gameRewardOffer?: { redemptionLimit?: string };
}

/** Per-region offer pricing. Set one of absoluteDiscount, relativeDiscount or noOverride. */
export interface OneTimeOfferRegionalConfig {
  /** ISO 3166-2 region code, e.g. "US". */
  regionCode: string;
  availability: "AVAILABLE" | "NO_LONGER_AVAILABLE";
  /** Amount subtracted from the purchase option price. */
  absoluteDiscount?: Money;
  /** Fraction of the purchase option price the user pays, strictly between 0 and 1. */
  relativeDiscount?: number;
  /** Use the purchase option's price for this region. */
  noOverride?: Record<string, never>;
}

export interface OneTimeProductsListResponse {
  oneTimeProducts: OneTimeProduct[];
  nextPageToken?: string;
}

export interface OneTimeOffersListResponse {
  oneTimeProductOffers?: OneTimeOffer[];
  /** @deprecated Use oneTimeProductOffers */
  oneTimeOffers?: OneTimeOffer[];
  nextPageToken?: string;
}

// --- Purchase Options (removed: standalone /purchaseOptions/ resource does not exist in API) ---
// Purchase options are managed through /oneTimeProducts/{id}/purchaseOptions/ paths.
// See oneTimeProducts methods for the correct API surface.

// --- System APKs ---

export interface SystemApkDeviceSpec {
  supportedAbis?: string[];
  supportedLocales?: string[];
  screenDensity?: number;
}

export interface SystemApkOptions {
  uncompressedNativeLibraries?: boolean;
  uncompressedDexFiles?: boolean;
  rotated?: boolean;
}

export interface SystemApkVariant {
  variantId?: number;
  deviceSpec?: SystemApkDeviceSpec;
  options?: SystemApkOptions;
}

// --- IAP Batch Operations ---

export interface InAppProductsBatchUpdateRequest {
  requests: { inappproduct: InAppProduct; packageName: string; sku: string }[];
}

export interface InAppProductsBatchUpdateResponse {
  inappproducts: InAppProduct[];
}

export interface InAppProductsBatchGetRequest {
  packageName: string;
  sku: string[];
}

// --- Resumable Upload ---

export interface UploadProgressEvent {
  /** Bytes uploaded so far */
  bytesUploaded: number;
  /** Total file size in bytes */
  totalBytes: number;
  /** Percentage 0-100 */
  percent: number;
  /** Bytes per second throughput */
  bytesPerSecond: number;
  /** Estimated seconds remaining */
  etaSeconds: number;
}

export interface ResumableUploadOptions {
  /** Chunk size in bytes. Must be a multiple of 256 KB. Default: 8 MB */
  chunkSize?: number;
  /** Progress callback fired after each chunk */
  onProgress?: (event: UploadProgressEvent) => void;
  /** Existing session URI to resume a previous upload */
  resumeSessionUri?: string;
  /** Maximum resume attempts per chunk before giving up. Default: 5 */
  maxResumeAttempts?: number;
  /**
   * Optional JSON metadata to include in the initial session-initiation POST.
   * When present, the initial request uses `Content-Type: application/json; charset=UTF-8`
   * and the serialized body. Used by APIs like Play Custom App Publishing that
   * accept resource metadata alongside the media upload (CustomApp.title, etc.).
   * When omitted, the initial request sends an empty body (default Publisher API behavior).
   */
  initialMetadata?: object;
}

// --- Release Lifecycle (applications.tracks.releases) ---

export interface ReleaseSummary {
  releaseName?: string;
  track: string;
  activeArtifacts?: { versionCode: number }[];
  releaseLifecycleState?:
    | "RELEASE_LIFECYCLE_STATE_UNSPECIFIED"
    | "DRAFT"
    | "NOT_SENT_FOR_REVIEW"
    | "IN_REVIEW"
    | "APPROVED_NOT_PUBLISHED"
    | "NOT_APPROVED"
    | "PUBLISHED";
}

export interface ReleasesListResponse {
  releases: ReleaseSummary[];
}

// --- Subscription Batch Operations ---

export interface SubscriptionsBatchGetRequest {
  productIds: string[];
}

export interface SubscriptionsBatchGetResponse {
  subscriptions: Subscription[];
}

export interface SubscriptionsBatchUpdateRequest {
  requests: {
    subscription: Subscription;
    updateMask?: string;
    regionsVersion?: { version?: string };
    allowMissing?: boolean;
    latencyTolerance?: string;
  }[];
}

export interface SubscriptionsBatchUpdateResponse {
  subscriptions: Subscription[];
}

// --- IAP Batch Delete ---

export interface InAppProductsBatchDeleteRequest {
  requests: { packageName: string; sku: string; latencyTolerance?: string }[];
}

// --- App Signing (applications.appSigning, discovery rev 20260826) ---
//
// Warning: these types back an advanced, enterprise-only API. Standard Play App
// Signing enrollment with Google-generated or Google-managed keys CANNOT be done
// via the API — it is a Play Console operation. The methods below are strictly for
// organizations with mandatory compliance, regulatory, or policy requirements to
// retain key custody in an external Google Cloud KMS instance.
// See https://support.google.com/googleplay/android-developer/answer/9842756

/** Reference to a private key hosted in developer-managed Google Cloud KMS. */
export interface CloudKmsKey {
  /**
   * Resource identifier of the private key hosted in Google Cloud KMS. The Google Play
   * service account must be granted Decrypt and Sign permissions on this resource.
   * Format:
   * `projects/{project}/locations/{location}/keyRings/{ring}/cryptoKeys/{key}/cryptoKeyVersions/{version}`
   */
  cryptoKeyVersionResource: string;
}

/** Cloud KMS key and the certificate associated with the key. */
export interface CloudKmsKeyAndCert {
  cloudKmsKey: CloudKmsKey;
  /** Certificate associated with the key, as base64-encoded PEM bytes. */
  pemCertificate: string;
}

/**
 * Change the signing key of a new app to an external Cloud KMS key.
 * The app must not have published to Open testing or Production tracks.
 */
export interface EnrollNewApp {
  cloudKmsKeyAndCert: CloudKmsKeyAndCert;
}

/** Enroll an existing app into Play signing using an external Cloud KMS key. */
export interface EnrollExistingApp {
  cloudKmsKey: CloudKmsKey;
}

/** Hash digests of a certificate. */
export interface CertificateHashes {
  /** Hex-encoded MD5 hash, e.g. `43:51:43:A1:B5:FC:8B:B7:0A:3A:A9:B1:0F:66:73:A8`. */
  certificateHashMd5?: string;
  /** Hex-encoded SHA1 hash, e.g. `86:61:97:1A:D5:EF:E5:74:1E:A7:5B:84:7C:68:37:65:CD:94:16:DE`. */
  certificateHashSha1?: string;
  /** Hex-encoded SHA256 hash. */
  certificateHashSha256?: string;
}

/**
 * Request to enroll an app into Play App Signing using a self-hosted Cloud KMS key.
 * Exactly one of `enrollNewApp` / `enrollExistingApp` may be set (oneof).
 */
export interface EnrollAppRequest {
  enrollNewApp?: EnrollNewApp;
  enrollExistingApp?: EnrollExistingApp;
  /** Certificate associated with the upload key, as base64-encoded PEM bytes. */
  pemUploadCertificate?: string;
}

export interface EnrollAppResponse {
  /** Upload certificate hashes. Set only when `pemUploadCertificate` was in the request. */
  uploadCertificate?: CertificateHashes;
  /** Signing certificate hashes. Always set. */
  signingCertificate: CertificateHashes;
}

/** Reason for rotating the app signing key. `KEY_ROTATION_REASON_UNSPECIFIED` cannot be used. */
export type KeyRotationReason =
  | "KEY_ROTATION_REASON_UNSPECIFIED"
  | "COMPROMISED_KEY"
  | "USE_STRONGER_KEY"
  | "USE_SAME_KEY_FOR_MULTIPLE_APPS"
  | "ROUTINE_KEY_UPGRADE"
  | "OTHER";

/** Rotated Cloud KMS key plus its associated proof of rotation. */
export interface RotatedCloudKmsKey {
  cloudKmsKeyAndCert: CloudKmsKeyAndCert;
  /**
   * Proof-of-rotation, as base64-encoded bytes. See "creating signing certificate lineages":
   * https://developer.android.com/studio/command-line/apksigner#rotate_signing_keys_2
   */
  signingCertificateLineage: string;
}

/** Request to rotate an app's signing key. Self-hosted Cloud KMS enrollments only. */
export interface RotateAppSigningKeyRequest {
  keyRotationReason: KeyRotationReason;
  rotatedCloudKmsKey: RotatedCloudKmsKey;
}

export interface RotateAppSigningKeyResponse {
  /** The rotated key certificate hashes for the app. Always set. */
  rotatedKeyCertificate: CertificateHashes;
}
