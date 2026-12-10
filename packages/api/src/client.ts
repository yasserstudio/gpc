import { PlayApiError } from "./errors.js";
import { createHttpClient } from "./http.js";

const p = (segment: string): string => encodeURIComponent(segment);

const _deprecationWarned = new Set<string>();
function warnOnce(code: string, msg: string): void {
  if (_deprecationWarned.has(code)) return;
  _deprecationWarned.add(code);
  if (typeof process !== "undefined" && process.emitWarning) {
    process.emitWarning(msg, { type: "DeprecationWarning", code });
  }
}
import type { RateLimiter } from "./rate-limiter.js";
import { resolveBucket, createRateLimiter } from "./rate-limiter.js";
import type {
  ApiClientOptions,
  ApkInfo,
  ApksListResponse,
  AppDetails,
  AppEdit,
  AppRecoveriesListResponse,
  AppRecoveryAction,
  AppRecoveryTargeting,
  CreateAppRecoveryActionRequest,
  BasePlanMigratePricesRequest,
  BatchMigratePricesRequest,
  BatchMigratePricesResponse,
  Bundle,
  BundleListResponse,
  ConvertRegionPricesRequest,
  ConvertRegionPricesResponse,
  CountryAvailability,
  DataSafetyRequest,
  DataSafetyResponse,
  DeobfuscationFile,
  DeobfuscationFileType,
  DeobfuscationUploadResponse,
  DeviceTierConfig,
  DeviceTierConfigsListResponse,
  EditCommitOptions,
  ExpansionFile,
  ExpansionFileType,
  ExternalTransaction,
  MutationOptions,
  ExternalTransactionRefund,
  ExternallyHostedApk,
  ExternallyHostedApkResponse,
  Image,
  ImageType,
  ImageUploadResponse,
  ImagesDeleteAllResponse,
  ImagesListResponse,
  InAppProduct,
  InAppProductsListResponse,
  Listing,
  ListingsListResponse,
  OffersListResponse,
  ProductPurchase,
  Release,
  Review,
  ReviewReplyRequest,
  ReviewReplyResponse,
  ReviewsListOptions,
  ReviewsListResponse,
  Subscription,
  SubscriptionDeferRequest,
  SubscriptionDeferResponse,
  SubscriptionOffer,
  SubscriptionPurchase,
  SubscriptionPurchaseV2,
  SubscriptionsListResponse,
  Testers,
  Track,
  TrackListResponse,
  VoidedPurchasesListResponse,
  OneTimeProduct,
  OneTimeProductsListResponse,
  OneTimeOffer,
  OneTimeOffersListResponse,
  InternalAppSharingArtifact,
  GeneratedApksPerSigningKey,
  GeneratedApksListResponse,
  SystemApkVariant,
  InAppProductsBatchUpdateRequest,
  InAppProductsBatchUpdateResponse,
  ResumableUploadOptions,
  Order,
  BatchGetOrdersResponse,
  OrdersReviewRefundRequest,
  ProductPurchaseV2,
  AcknowledgeSubscriptionRequest,
  RevokeSubscriptionV2Request,
  SubscriptionsV2CancelRequest,
  CancelPlanTransitionRequest,
  SchedulePlanTransitionRequest,
  SchedulePlanTransitionResponse,
  SubscriptionsV2DeferRequest,
  ActivateOfferTargetingRequest,
  DeactivateOfferTargetingRequest,
  SubscriptionsV2DeferResponse,
  ReleaseSummary,
  ReleasesListResponse,
  SubscriptionsBatchGetResponse,
  SubscriptionsBatchUpdateRequest,
  SubscriptionsBatchUpdateResponse,
  ProductUpdateLatencyTolerance,
  EnrollAppRequest,
  EnrollAppResponse,
  RotateAppSigningKeyRequest,
  RotateAppSigningKeyResponse,
} from "./types.js";

export interface PlayApiClient {
  edits: {
    insert(packageName: string): Promise<AppEdit>;
    get(packageName: string, editId: string): Promise<AppEdit>;
    validate(packageName: string, editId: string): Promise<AppEdit>;
    commit(packageName: string, editId: string, options?: EditCommitOptions): Promise<AppEdit>;
    delete(packageName: string, editId: string): Promise<void>;
  };

  details: {
    get(packageName: string, editId: string): Promise<AppDetails>;
    update(packageName: string, editId: string, details: Partial<AppDetails>): Promise<AppDetails>;
    patch(packageName: string, editId: string, partial: Partial<AppDetails>): Promise<AppDetails>;
  };

  bundles: {
    list(packageName: string, editId: string): Promise<Bundle[]>;
    upload(
      packageName: string,
      editId: string,
      filePath: string,
      uploadOptions?: ResumableUploadOptions,
      deviceTierConfigId?: string,
    ): Promise<Bundle>;
  };

  tracks: {
    list(packageName: string, editId: string): Promise<Track[]>;
    get(packageName: string, editId: string, track: string): Promise<Track>;
    create(
      packageName: string,
      editId: string,
      trackName: string,
      options?: { type?: string; formFactor?: string },
    ): Promise<Track>;
    update(packageName: string, editId: string, track: string, release: Release): Promise<Track>;
    patch(packageName: string, editId: string, track: string, release: Release): Promise<Track>;
  };

  releases: {
    list(packageName: string, track: string): Promise<ReleaseSummary[]>;
  };

  apks: {
    list(packageName: string, editId: string): Promise<ApkInfo[]>;
    upload(
      packageName: string,
      editId: string,
      filePath: string,
      uploadOptions?: ResumableUploadOptions,
    ): Promise<ApkInfo>;
    addExternallyHosted(
      packageName: string,
      editId: string,
      data: ExternallyHostedApk,
    ): Promise<ExternallyHostedApkResponse>;
  };

  listings: {
    list(packageName: string, editId: string): Promise<Listing[]>;
    get(packageName: string, editId: string, language: string): Promise<Listing>;
    update(
      packageName: string,
      editId: string,
      language: string,
      listing: Omit<Listing, "language">,
    ): Promise<Listing>;
    patch(
      packageName: string,
      editId: string,
      language: string,
      partial: Partial<Omit<Listing, "language">>,
    ): Promise<Listing>;
    delete(packageName: string, editId: string, language: string): Promise<void>;
    deleteAll(packageName: string, editId: string): Promise<void>;
  };

  images: {
    list(
      packageName: string,
      editId: string,
      language: string,
      imageType: ImageType,
    ): Promise<Image[]>;
    upload(
      packageName: string,
      editId: string,
      language: string,
      imageType: ImageType,
      filePath: string,
      /** `aiGenerated` attests, per the developer, whether the image was generated by AI. */
      options?: { aiGenerated?: boolean },
    ): Promise<Image>;
    delete(
      packageName: string,
      editId: string,
      language: string,
      imageType: ImageType,
      imageId: string,
    ): Promise<void>;
    deleteAll(
      packageName: string,
      editId: string,
      language: string,
      imageType: ImageType,
    ): Promise<Image[]>;
  };

  expansionFiles: {
    get(
      packageName: string,
      editId: string,
      apkVersionCode: number,
      expansionFileType: ExpansionFileType,
    ): Promise<ExpansionFile>;
    update(
      packageName: string,
      editId: string,
      apkVersionCode: number,
      expansionFileType: ExpansionFileType,
      data: ExpansionFile,
    ): Promise<ExpansionFile>;
    patch(
      packageName: string,
      editId: string,
      apkVersionCode: number,
      expansionFileType: ExpansionFileType,
      data: Partial<ExpansionFile>,
    ): Promise<ExpansionFile>;
    upload(
      packageName: string,
      editId: string,
      apkVersionCode: number,
      expansionFileType: ExpansionFileType,
      filePath: string,
    ): Promise<ExpansionFile>;
  };

  countryAvailability: {
    get(packageName: string, editId: string, track: string): Promise<CountryAvailability>;
  };

  dataSafety: {
    update(packageName: string, data: DataSafetyRequest): Promise<DataSafetyResponse>;
  };

  reviews: {
    list(packageName: string, options?: ReviewsListOptions): Promise<ReviewsListResponse>;
    get(packageName: string, reviewId: string, translationLanguage?: string): Promise<Review>;
    reply(packageName: string, reviewId: string, replyText: string): Promise<ReviewReplyResponse>;
  };

  subscriptions: {
    list(
      packageName: string,
      options?: { pageToken?: string; pageSize?: number },
    ): Promise<SubscriptionsListResponse>;
    get(packageName: string, productId: string): Promise<Subscription>;
    create(
      packageName: string,
      data: Subscription,
      productId?: string,
      regionsVersion?: string,
    ): Promise<Subscription>;
    update(
      packageName: string,
      productId: string,
      data: Subscription,
      updateMask?: string,
      regionsVersion?: string,
      options?: MutationOptions,
    ): Promise<Subscription>;
    delete(packageName: string, productId: string): Promise<void>;
    batchGet(packageName: string, productIds: string[]): Promise<Subscription[]>;
    batchUpdate(
      packageName: string,
      requests: SubscriptionsBatchUpdateRequest,
    ): Promise<SubscriptionsBatchUpdateResponse>;
    activateBasePlan(
      packageName: string,
      productId: string,
      basePlanId: string,
      options?: { latencyTolerance?: ProductUpdateLatencyTolerance },
    ): Promise<Subscription>;
    deactivateBasePlan(
      packageName: string,
      productId: string,
      basePlanId: string,
      options?: { latencyTolerance?: ProductUpdateLatencyTolerance },
    ): Promise<Subscription>;
    deleteBasePlan(packageName: string, productId: string, basePlanId: string): Promise<void>;
    migratePrices(
      packageName: string,
      productId: string,
      basePlanId: string,
      body: BasePlanMigratePricesRequest,
    ): Promise<void>;
    batchMigratePrices(
      packageName: string,
      productId: string,
      body: BatchMigratePricesRequest,
    ): Promise<BatchMigratePricesResponse>;
    listOffers(
      packageName: string,
      productId: string,
      basePlanId: string,
      options?: { pageSize?: number; pageToken?: string },
    ): Promise<OffersListResponse>;
    getOffer(
      packageName: string,
      productId: string,
      basePlanId: string,
      offerId: string,
    ): Promise<SubscriptionOffer>;
    createOffer(
      packageName: string,
      productId: string,
      basePlanId: string,
      data: SubscriptionOffer,
      offerId?: string,
      regionsVersion?: string,
    ): Promise<SubscriptionOffer>;
    updateOffer(
      packageName: string,
      productId: string,
      basePlanId: string,
      offerId: string,
      data: SubscriptionOffer,
      updateMask?: string,
      regionsVersion?: string,
      options?: MutationOptions,
    ): Promise<SubscriptionOffer>;
    deleteOffer(
      packageName: string,
      productId: string,
      basePlanId: string,
      offerId: string,
    ): Promise<void>;
    activateOffer(
      packageName: string,
      productId: string,
      basePlanId: string,
      offerId: string,
      options?: { latencyTolerance?: ProductUpdateLatencyTolerance },
    ): Promise<SubscriptionOffer>;
    deactivateOffer(
      packageName: string,
      productId: string,
      basePlanId: string,
      offerId: string,
      options?: { latencyTolerance?: ProductUpdateLatencyTolerance },
    ): Promise<SubscriptionOffer>;
    batchUpdateBasePlanStates(
      packageName: string,
      productId: string,
      requests: {
        requests: Array<{
          activateBasePlanRequest?: { basePlanId: string };
          deactivateBasePlanRequest?: { basePlanId: string };
        }>;
      },
    ): Promise<Subscription>;
    batchGetOffers(
      packageName: string,
      productId: string,
      basePlanId: string,
      offerIds: string[],
    ): Promise<{ subscriptionOffers: SubscriptionOffer[] }>;
    batchUpdateOffers(
      packageName: string,
      productId: string,
      basePlanId: string,
      requests: {
        requests: Array<{
          subscriptionOffer: Partial<SubscriptionOffer>;
          updateMask?: string;
          regionsVersion?: string;
        }>;
      },
    ): Promise<{ subscriptionOffers: SubscriptionOffer[] }>;
    batchUpdateOfferStates(
      packageName: string,
      productId: string,
      basePlanId: string,
      requests: {
        requests: Array<{
          activateSubscriptionOfferRequest?: { offerId: string };
          deactivateSubscriptionOfferRequest?: { offerId: string };
        }>;
      },
    ): Promise<Subscription>;
  };

  inappproducts: {
    list(
      packageName: string,
      options?: { token?: string; maxResults?: number },
    ): Promise<InAppProductsListResponse>;
    get(packageName: string, sku: string): Promise<InAppProduct>;
    create(
      packageName: string,
      data: InAppProduct,
      options?: { autoConvertMissingPrices?: boolean },
    ): Promise<InAppProduct>;
    update(
      packageName: string,
      sku: string,
      data: InAppProduct,
      options?: {
        autoConvertMissingPrices?: boolean;
        allowMissing?: boolean;
        latencyTolerance?: string;
      },
    ): Promise<InAppProduct>;
    patch(
      packageName: string,
      sku: string,
      data: Partial<InAppProduct>,
      options?: { autoConvertMissingPrices?: boolean; latencyTolerance?: string },
    ): Promise<InAppProduct>;
    delete(
      packageName: string,
      sku: string,
      options?: { latencyTolerance?: string },
    ): Promise<void>;
    batchUpdate(
      packageName: string,
      requests: InAppProductsBatchUpdateRequest,
    ): Promise<InAppProductsBatchUpdateResponse>;
    batchGet(packageName: string, skus: string[]): Promise<InAppProduct[]>;
    batchDelete(packageName: string, skus: string[]): Promise<void>;
  };

  purchases: {
    getProduct(packageName: string, productId: string, token: string): Promise<ProductPurchase>;
    acknowledgeProduct(
      packageName: string,
      productId: string,
      token: string,
      body?: { developerPayload?: string },
    ): Promise<void>;
    consumeProduct(packageName: string, productId: string, token: string): Promise<void>;
    getSubscriptionV2(packageName: string, token: string): Promise<SubscriptionPurchaseV2>;
    getSubscriptionV1(
      packageName: string,
      subscriptionId: string,
      token: string,
    ): Promise<SubscriptionPurchase>;
    cancelSubscription(packageName: string, subscriptionId: string, token: string): Promise<void>;
    deferSubscription(
      packageName: string,
      subscriptionId: string,
      token: string,
      body: SubscriptionDeferRequest,
    ): Promise<SubscriptionDeferResponse>;
    acknowledgeSubscription(
      packageName: string,
      subscriptionId: string,
      token: string,
      body?: AcknowledgeSubscriptionRequest,
    ): Promise<void>;
    revokeSubscriptionV2(
      packageName: string,
      token: string,
      body: RevokeSubscriptionV2Request,
    ): Promise<void>;
    // refundSubscriptionV2 removed: endpoint does not exist in official API.
    // Use orders.refund or revokeSubscriptionV2 with revocationContext instead.
    cancelSubscriptionV2(
      packageName: string,
      token: string,
      body: SubscriptionsV2CancelRequest,
    ): Promise<void>;
    /**
     * Target a per-user retention offer (`retentionPerUserRule`) at one purchase.
     * Google answers 204 with no body; idempotent. (Nov 2026)
     */
    activateOfferTargeting(packageName: string, token: string, offerId: string): Promise<void>;
    /** Remove a per-user offer targeting from one purchase. 204, idempotent. (Nov 2026) */
    deactivateOfferTargeting(packageName: string, token: string, offerId: string): Promise<void>;
    /**
     * Cancel a tentative plan transition before Google Play creates its renewal
     * order. Empty response. A stale etag is 400 FAILED_PRECONDITION. (Dec 2026, experimental)
     */
    cancelPlanTransition(
      packageName: string,
      token: string,
      body: CancelPlanTransitionRequest,
    ): Promise<void>;
    /**
     * Schedule a plan transition to the base plan's transition target
     * (`BasePlan.transitionTargetConfig`), 30 to 397 days ahead. CLI:
     * `gpc purchases subscription schedule-transition`. (Dec 2026, experimental)
     */
    schedulePlanTransition(
      packageName: string,
      token: string,
      body: SchedulePlanTransitionRequest,
    ): Promise<SchedulePlanTransitionResponse>;
    /** V2 defer for subscriptions with add-ons. (Jan 2026) */
    deferSubscriptionV2(
      packageName: string,
      token: string,
      body: SubscriptionsV2DeferRequest,
    ): Promise<SubscriptionsV2DeferResponse>;
    /** V2 product purchase details for multi-offer OTPs. (Jun 2025) */
    getProductV2(packageName: string, token: string): Promise<ProductPurchaseV2>;
    listVoided(
      packageName: string,
      options?: {
        startTime?: string;
        endTime?: string;
        type?: number;
        includeQuantityBasedPartialRefund?: boolean;
        maxResults?: number;
        token?: string;
      },
    ): Promise<VoidedPurchasesListResponse>;
  };

  orders: {
    get(packageName: string, orderId: string): Promise<Order>;
    batchGet(packageName: string, orderIds: string[]): Promise<Order[]>;
    refund(packageName: string, orderId: string, options?: { revoke?: boolean }): Promise<void>;
    /** Provide refund preference and purchase usage for a chargeback request. (Aug 2026) */
    reviewRefund(
      packageName: string,
      orderId: string,
      body: OrdersReviewRefundRequest,
    ): Promise<void>;
  };

  monetization: {
    convertRegionPrices(
      packageName: string,
      price: ConvertRegionPricesRequest,
    ): Promise<ConvertRegionPricesResponse>;
  };

  testers: {
    get(packageName: string, editId: string, track: string): Promise<Testers>;
    update(packageName: string, editId: string, track: string, testers: Testers): Promise<Testers>;
    patch(
      packageName: string,
      editId: string,
      track: string,
      testers: Partial<Testers>,
    ): Promise<Testers>;
  };

  deobfuscation: {
    upload(
      packageName: string,
      editId: string,
      versionCode: number,
      filePath: string,
      fileType?: DeobfuscationFileType,
    ): Promise<DeobfuscationFile>;
  };

  appRecovery: {
    list(packageName: string, versionCode?: number): Promise<AppRecoveryAction[]>;
    cancel(packageName: string, appRecoveryId: string): Promise<void>;
    deploy(packageName: string, appRecoveryId: string): Promise<void>;
    create(
      packageName: string,
      request: CreateAppRecoveryActionRequest,
    ): Promise<AppRecoveryAction>;
    addTargeting(
      packageName: string,
      appRecoveryId: string,
      targeting: AppRecoveryTargeting,
    ): Promise<AppRecoveryAction>;
  };

  externalTransactions: {
    create(
      packageName: string,
      data: ExternalTransaction,
      externalTransactionId: string,
    ): Promise<ExternalTransaction>;
    get(packageName: string, transactionId: string): Promise<ExternalTransaction>;
    refund(
      packageName: string,
      transactionId: string,
      refundData: ExternalTransactionRefund,
    ): Promise<ExternalTransaction>;
  };

  deviceTiers: {
    list(packageName: string): Promise<DeviceTierConfig[]>;
    get(packageName: string, configId: string): Promise<DeviceTierConfig>;
    create(
      packageName: string,
      config: DeviceTierConfig,
      /** `allowUnknownDevices` accepts device IDs unknown to Play's device catalog. */
      options?: { allowUnknownDevices?: boolean },
    ): Promise<DeviceTierConfig>;
  };

  oneTimeProducts: {
    list(
      packageName: string,
      options?: { pageToken?: string; pageSize?: number },
    ): Promise<OneTimeProductsListResponse>;
    get(packageName: string, productId: string): Promise<OneTimeProduct>;
    create(
      packageName: string,
      product: OneTimeProduct,
      regionsVersion?: string,
    ): Promise<OneTimeProduct>;
    update(
      packageName: string,
      productId: string,
      product: Partial<OneTimeProduct>,
      updateMask?: string,
      regionsVersion?: string,
      options?: MutationOptions,
    ): Promise<OneTimeProduct>;
    delete(packageName: string, productId: string): Promise<void>;
    listOffers(
      packageName: string,
      productId: string,
      purchaseOptionId?: string,
      options?: { pageSize?: number; pageToken?: string },
    ): Promise<OneTimeOffersListResponse>;
    getOffer(
      packageName: string,
      productId: string,
      purchaseOptionId: string,
      offerId: string,
    ): Promise<OneTimeOffer>;
    createOffer(
      packageName: string,
      productId: string,
      purchaseOptionId: string,
      offer: OneTimeOffer,
      regionsVersion?: string,
    ): Promise<OneTimeOffer>;
    updateOffer(
      packageName: string,
      productId: string,
      purchaseOptionId: string,
      offerId: string,
      offer: Partial<OneTimeOffer>,
      updateMask?: string,
      regionsVersion?: string,
      options?: MutationOptions,
    ): Promise<OneTimeOffer>;
    deleteOffer(
      packageName: string,
      productId: string,
      purchaseOptionId: string,
      offerId: string,
    ): Promise<void>;
    batchGet(packageName: string, productIds: string[]): Promise<OneTimeProduct[]>;
    batchUpdate(
      packageName: string,
      requests: {
        requests: Array<{
          oneTimeProduct: Partial<OneTimeProduct>;
          updateMask?: string;
          regionsVersion?: string;
        }>;
      },
    ): Promise<{ oneTimeProducts: OneTimeProduct[] }>;
    batchDelete(packageName: string, productIds: string[]): Promise<void>;

    // Purchase option batch operations
    batchDeletePurchaseOptions(
      packageName: string,
      productId: string,
      requests: Array<{
        packageName: string;
        productId: string;
        purchaseOptionId: string;
        force?: boolean;
        latencyTolerance?: string;
      }>,
    ): Promise<void>;
    batchUpdatePurchaseOptionStates(
      packageName: string,
      productId: string,
      requests: Array<{
        activatePurchaseOptionRequest?: {
          packageName: string;
          productId: string;
          purchaseOptionId: string;
          latencyTolerance?: string;
        };
        deactivatePurchaseOptionRequest?: {
          packageName: string;
          productId: string;
          purchaseOptionId: string;
          latencyTolerance?: string;
        };
      }>,
    ): Promise<{ oneTimeProducts: OneTimeProduct[] }>;

    // Offer lifecycle
    activateOffer(
      packageName: string,
      productId: string,
      purchaseOptionId: string,
      offerId: string,
    ): Promise<OneTimeOffer>;
    deactivateOffer(
      packageName: string,
      productId: string,
      purchaseOptionId: string,
      offerId: string,
    ): Promise<OneTimeOffer>;
    // Offer batch operations
    cancelOffer(
      packageName: string,
      productId: string,
      purchaseOptionId: string,
      offerId: string,
      latencyTolerance?: string,
    ): Promise<OneTimeOffer>;
    batchGetOffers(
      packageName: string,
      productId: string,
      purchaseOptionId: string,
      requests: Array<{
        packageName: string;
        productId: string;
        purchaseOptionId: string;
        offerId: string;
      }>,
    ): Promise<{ oneTimeProductOffers: OneTimeOffer[] }>;
    batchUpdateOffers(
      packageName: string,
      productId: string,
      purchaseOptionId: string,
      requests: Array<{
        oneTimeProductOffer: Partial<OneTimeOffer>;
        updateMask?: string;
        regionsVersion?: { version: string };
        allowMissing?: boolean;
        latencyTolerance?: string;
      }>,
    ): Promise<{ oneTimeProductOffers: OneTimeOffer[] }>;
    batchUpdateOfferStates(
      packageName: string,
      productId: string,
      purchaseOptionId: string,
      requests: Array<{
        activateOneTimeProductOfferRequest?: Record<string, unknown>;
        deactivateOneTimeProductOfferRequest?: Record<string, unknown>;
        cancelOneTimeProductOfferRequest?: Record<string, unknown>;
      }>,
    ): Promise<{ oneTimeProductOffers: OneTimeOffer[] }>;
    batchDeleteOffers(
      packageName: string,
      productId: string,
      purchaseOptionId: string,
      requests: Array<{
        packageName: string;
        productId: string;
        purchaseOptionId: string;
        offerId: string;
        latencyTolerance?: string;
      }>,
    ): Promise<void>;
  };

  internalAppSharing: {
    uploadBundle(packageName: string, bundlePath: string): Promise<InternalAppSharingArtifact>;
    uploadApk(packageName: string, apkPath: string): Promise<InternalAppSharingArtifact>;
  };

  generatedApks: {
    list(packageName: string, versionCode: number): Promise<GeneratedApksPerSigningKey[]>;
    download(packageName: string, versionCode: number, downloadId: string): Promise<ArrayBuffer>;
  };

  systemApks: {
    create(
      packageName: string,
      versionCode: number,
      variant: SystemApkVariant,
    ): Promise<SystemApkVariant>;
    list(packageName: string, versionCode: number): Promise<{ variants: SystemApkVariant[] }>;
    get(packageName: string, versionCode: number, variantId: number): Promise<SystemApkVariant>;
    download(packageName: string, versionCode: number, variantId: number): Promise<ArrayBuffer>;
  };

  /**
   * Play App Signing with a self-hosted Google Cloud KMS key (advanced, enterprise only).
   *
   * Warning: do not use this for standard Play App Signing enrollment. Standard enrollment
   * with Google-generated or Google-managed keys cannot be done via API — it is a Play
   * Console operation. These methods exist for organizations with mandatory compliance,
   * regulatory, or policy requirements to retain key custody in an external Cloud KMS
   * instance, and require an active, properly configured Cloud KMS key with IAM
   * permissions already granted to Google Play.
   * https://support.google.com/googleplay/android-developer/answer/9842756
   */
  appSigning: {
    enroll(packageName: string, request: EnrollAppRequest): Promise<EnrollAppResponse>;
    rotateKey(
      packageName: string,
      request: RotateAppSigningKeyRequest,
    ): Promise<RotateAppSigningKeyResponse>;
  };
}

const DEFAULT_REGIONS_VERSION = "2022/02";

function applyMutationOptions(params: Record<string, string>, options?: MutationOptions): void {
  if (options?.allowMissing) params["allowMissing"] = "true";
  if (options?.latencyTolerance) params["latencyTolerance"] = options.latencyTolerance;
}

// --- One-time product offers ---------------------------------------------
// Google publishes NO singular get/create/patch/delete for one-time-product offers.
// androidpublisher discovery rev 20260826 exposes only list, batchGet, batchUpdate,
// batchDelete, batchUpdateStates and the activate/deactivate/cancel actions under
// monetization.onetimeproducts.purchaseOptions.offers -- the singular routes return
// Google's HTML 404. The singular client methods are therefore single-element batch calls.
// Only `list` documents the "-" purchase-option wildcard, so the batch-backed singular
// methods require a concrete purchase option ID.

// Fields that can never appear in an offer updateMask: the four identity fields that
// address the offer, plus the output-only fields Google returns on a read (`state` and
// `regionsVersion` are readOnly on OneTimeProductOffer), so a get -> edit -> update
// round trip does not mask fields the API refuses to write.
const OTP_OFFER_UNMASKABLE_FIELDS = new Set([
  "packageName",
  "productId",
  "purchaseOptionId",
  "offerId",
  "state",
  "regionsVersion",
]);

function requireConcretePurchaseOption(purchaseOptionId: string, verb: string): void {
  if (purchaseOptionId && purchaseOptionId !== "-") return;
  throw new PlayApiError(
    `A concrete purchase option ID is required to ${verb} a one-time product offer`,
    "API_INVALID_INPUT",
    0,
    'Pass the purchase option ID (--purchase-option <id>). The "-" wildcard is only supported when listing offers.',
  );
}

// A `*` mask would ask Google to overwrite every field of the offer with whatever the
// caller happened to send, so an empty derived mask is a caller error, never a wildcard.
function otpOfferUpdateMask(offer: Record<string, unknown>): string {
  const mask = Object.keys(offer)
    .filter((key) => !OTP_OFFER_UNMASKABLE_FIELDS.has(key))
    .join(",");
  if (!mask) {
    throw new PlayApiError(
      "nothing to update: the offer payload contains no updatable fields",
      "API_INVALID_INPUT",
      0,
      "Pass --update-mask <fields>, or include the fields to change in the offer payload.",
    );
  }
  return mask;
}

async function autoRateLimit(limiter: RateLimiter | undefined, path: string): Promise<void> {
  if (!limiter) return;
  const bucket = resolveBucket(path);
  await limiter.acquire(bucket);
}

export function createApiClient(options: ApiClientOptions): PlayApiClient {
  const rawHttp = createHttpClient(options);
  const defaultLimiter = createRateLimiter();
  const limiter = options.rateLimiter || defaultLimiter;

  // Wrap HTTP methods with automatic rate limiting based on path
  const http = {
    ...rawHttp,
    async get<T>(path: string, params?: Record<string, string>) {
      await autoRateLimit(limiter, path);
      return rawHttp.get<T>(path, params);
    },
    async post<T>(path: string, body?: unknown) {
      await autoRateLimit(limiter, path);
      return rawHttp.post<T>(path, body);
    },
    async put<T>(path: string, body?: unknown) {
      await autoRateLimit(limiter, path);
      return rawHttp.put<T>(path, body);
    },
    async patch<T>(path: string, body?: unknown) {
      await autoRateLimit(limiter, path);
      return rawHttp.patch<T>(path, body);
    },
    async delete<T>(path: string) {
      await autoRateLimit(limiter, path);
      return rawHttp.delete<T>(path);
    },
  };

  return {
    edits: {
      async insert(packageName) {
        const { data } = await http.post<AppEdit>(`/${p(packageName)}/edits`);
        return data;
      },

      async get(packageName, editId) {
        const { data } = await http.get<AppEdit>(`/${p(packageName)}/edits/${p(editId)}`);
        return data;
      },

      async validate(packageName, editId) {
        const { data } = await http.post<AppEdit>(`/${p(packageName)}/edits/${p(editId)}:validate`);
        return data;
      },

      async commit(packageName, editId, options?) {
        let path = `/${p(packageName)}/edits/${p(editId)}:commit`;
        if (options?.changesNotSentForReview || options?.changesInReviewBehavior) {
          const params = new URLSearchParams();
          if (options.changesNotSentForReview) params.set("changesNotSentForReview", "true");
          if (options.changesInReviewBehavior)
            params.set("changesInReviewBehavior", options.changesInReviewBehavior);
          path += `?${params.toString()}`;
        }
        const { data } = await http.post<AppEdit>(path);
        return data;
      },

      async delete(packageName, editId) {
        await http.delete(`/${p(packageName)}/edits/${p(editId)}`);
      },
    },

    details: {
      async get(packageName, editId) {
        const { data } = await http.get<AppDetails>(
          `/${p(packageName)}/edits/${p(editId)}/details`,
        );
        return data;
      },

      async update(packageName, editId, details) {
        const { data } = await http.put<AppDetails>(
          `/${p(packageName)}/edits/${p(editId)}/details`,
          details,
        );
        return data;
      },

      async patch(packageName, editId, partial) {
        const { data } = await http.patch<AppDetails>(
          `/${p(packageName)}/edits/${p(editId)}/details`,
          partial,
        );
        return data;
      },
    },

    bundles: {
      async list(packageName, editId) {
        const { data } = await http.get<BundleListResponse>(
          `/${p(packageName)}/edits/${p(editId)}/bundles`,
        );
        return data.bundles ?? [];
      },

      async upload(packageName, editId, filePath, uploadOptions?, deviceTierConfigId?) {
        let bundlePath = `/${p(packageName)}/edits/${p(editId)}/bundles`;
        if (deviceTierConfigId) {
          bundlePath += `?${new URLSearchParams({ deviceTierConfigId }).toString()}`;
        }
        const { data } = await http.uploadResumable<Bundle>(
          bundlePath,
          filePath,
          "application/octet-stream",
          uploadOptions,
        );
        if (!data || !data.versionCode) {
          throw new PlayApiError(
            "Upload succeeded but no bundle data returned",
            "API_EMPTY_RESPONSE",
            200,
            "This is unexpected. Retry the upload or contact Google Play support if the issue persists.",
          );
        }
        return data;
      },
    },

    tracks: {
      async list(packageName, editId) {
        const { data } = await http.get<TrackListResponse>(
          `/${p(packageName)}/edits/${p(editId)}/tracks`,
        );
        return data.tracks ?? [];
      },

      async get(packageName, editId, track) {
        const { data } = await http.get<Track>(
          `/${p(packageName)}/edits/${p(editId)}/tracks/${p(track)}`,
        );
        return data;
      },

      async create(packageName, editId, trackName, options?) {
        const { data } = await http.post<Track>(`/${p(packageName)}/edits/${p(editId)}/tracks`, {
          track: trackName,
          ...(options?.type && { type: options.type }),
          ...(options?.formFactor && { formFactor: options.formFactor }),
        });
        return data;
      },

      async update(packageName, editId, track, release) {
        const { data } = await http.put<Track>(
          `/${p(packageName)}/edits/${p(editId)}/tracks/${p(track)}`,
          {
            track,
            releases: [release],
          },
        );
        return data;
      },

      async patch(packageName, editId, track, release) {
        const { data } = await http.patch<Track>(
          `/${p(packageName)}/edits/${p(editId)}/tracks/${p(track)}`,
          {
            track,
            releases: [release],
          },
        );
        return data;
      },
    },

    releases: {
      async list(packageName, track) {
        const { data } = await http.get<ReleasesListResponse>(
          `/${p(packageName)}/tracks/${p(track)}/releases`,
        );
        return data.releases ?? [];
      },
    },

    apks: {
      async list(packageName, editId) {
        const { data } = await http.get<ApksListResponse>(
          `/${p(packageName)}/edits/${p(editId)}/apks`,
        );
        return data.apks ?? [];
      },

      async upload(packageName, editId, filePath, uploadOptions) {
        const { data } = await http.uploadResumable<ApkInfo>(
          `/${p(packageName)}/edits/${p(editId)}/apks`,
          filePath,
          "application/vnd.android.package-archive",
          uploadOptions,
        );
        if (!data || !data.versionCode) {
          throw new PlayApiError(
            "Upload succeeded but no APK data returned",
            "API_EMPTY_RESPONSE",
            200,
            "This is unexpected. Retry the upload or contact Google Play support if the issue persists.",
          );
        }
        return data;
      },

      async addExternallyHosted(packageName, editId, apkData) {
        const { data } = await http.post<ExternallyHostedApkResponse>(
          `/${p(packageName)}/edits/${p(editId)}/apks/externallyHosted`,
          { externallyHostedApk: apkData },
        );
        return data;
      },
    },

    listings: {
      async list(packageName, editId) {
        const { data } = await http.get<ListingsListResponse>(
          `/${p(packageName)}/edits/${p(editId)}/listings`,
        );
        return data.listings ?? [];
      },

      async get(packageName, editId, language) {
        const { data } = await http.get<Listing>(
          `/${p(packageName)}/edits/${p(editId)}/listings/${p(language)}`,
        );
        return data;
      },

      async update(packageName, editId, language, listing) {
        const { data } = await http.put<Listing>(
          `/${p(packageName)}/edits/${p(editId)}/listings/${p(language)}`,
          listing,
        );
        return data;
      },

      async patch(packageName, editId, language, partial) {
        const { data } = await http.patch<Listing>(
          `/${p(packageName)}/edits/${p(editId)}/listings/${p(language)}`,
          partial,
        );
        return data;
      },

      async delete(packageName, editId, language) {
        await http.delete(`/${p(packageName)}/edits/${p(editId)}/listings/${p(language)}`);
      },

      async deleteAll(packageName, editId) {
        await http.delete(`/${p(packageName)}/edits/${p(editId)}/listings`);
      },
    },

    images: {
      async list(packageName, editId, language, imageType) {
        const { data } = await http.get<ImagesListResponse>(
          `/${p(packageName)}/edits/${p(editId)}/listings/${p(language)}/${p(imageType)}`,
        );
        return data.images ?? [];
      },

      async upload(packageName, editId, language, imageType, filePath, options?) {
        // `aiGeneratedState` is only sent when the caller explicitly attests either way --
        // omitting it leaves the state unspecified (discovery rev 20260826).
        const aiGeneratedState =
          options?.aiGenerated === undefined
            ? ""
            : `?aiGeneratedState=${
                options.aiGenerated
                  ? "aiGeneratedStateAiGeneratedDeveloperAttested"
                  : "aiGeneratedStateNotAiGenerated"
              }`;
        const { data } = await http.upload<ImageUploadResponse>(
          `/${p(packageName)}/edits/${p(editId)}/listings/${p(language)}/${p(imageType)}${aiGeneratedState}`,
          filePath,
          filePath.endsWith(".png") ? "image/png" : "image/jpeg",
        );
        if (!data.image) {
          throw new PlayApiError(
            "Upload succeeded but no image data returned",
            "API_EMPTY_RESPONSE",
            200,
            "This is unexpected. Retry the upload or contact Google Play support if the issue persists.",
          );
        }
        return data.image;
      },

      async delete(packageName, editId, language, imageType, imageId) {
        await http.delete(
          `/${p(packageName)}/edits/${p(editId)}/listings/${p(language)}/${p(imageType)}/${p(imageId)}`,
        );
      },

      async deleteAll(packageName, editId, language, imageType) {
        const { data } = await http.delete<ImagesDeleteAllResponse>(
          `/${p(packageName)}/edits/${p(editId)}/listings/${p(language)}/${p(imageType)}`,
        );
        return data.deleted ?? [];
      },
    },

    expansionFiles: {
      async get(packageName, editId, apkVersionCode, expansionFileType) {
        const { data } = await http.get<ExpansionFile>(
          `/${p(packageName)}/edits/${p(editId)}/apks/${p(String(apkVersionCode))}/expansionFiles/${p(expansionFileType)}`,
        );
        return data;
      },

      async update(packageName, editId, apkVersionCode, expansionFileType, body) {
        const { data } = await http.put<ExpansionFile>(
          `/${p(packageName)}/edits/${p(editId)}/apks/${p(String(apkVersionCode))}/expansionFiles/${p(expansionFileType)}`,
          body,
        );
        return data;
      },

      async patch(packageName, editId, apkVersionCode, expansionFileType, body) {
        const { data } = await http.patch<ExpansionFile>(
          `/${p(packageName)}/edits/${p(editId)}/apks/${p(String(apkVersionCode))}/expansionFiles/${p(expansionFileType)}`,
          body,
        );
        return data;
      },

      async upload(packageName, editId, apkVersionCode, expansionFileType, filePath) {
        const { data } = await http.upload<{ expansionFile: ExpansionFile }>(
          `/${p(packageName)}/edits/${p(editId)}/apks/${p(String(apkVersionCode))}/expansionFiles/${p(expansionFileType)}`,
          filePath,
          "application/octet-stream",
        );
        if (!data.expansionFile) {
          throw new PlayApiError(
            "Upload succeeded but no expansion file data returned",
            "API_EMPTY_RESPONSE",
            200,
            "This is unexpected. Retry the upload or contact Google Play support if the issue persists.",
          );
        }
        return data.expansionFile;
      },
    },

    countryAvailability: {
      async get(packageName, editId, track) {
        const { data } = await http.get<CountryAvailability>(
          `/${p(packageName)}/edits/${p(editId)}/countryAvailability/${p(track)}`,
        );
        return data;
      },
    },

    dataSafety: {
      async update(packageName, body) {
        const { data } = await http.post<DataSafetyResponse>(`/${p(packageName)}/dataSafety`, body);
        return data;
      },
    },

    reviews: {
      async list(packageName, options?) {
        const params: Record<string, string> = {};
        if (options?.token) params["token"] = options.token;
        if (options?.maxResults) params["maxResults"] = String(options.maxResults);
        if (options?.startIndex !== undefined) params["startIndex"] = String(options.startIndex);
        if (options?.translationLanguage)
          params["translationLanguage"] = options.translationLanguage;
        const hasParams = Object.keys(params).length > 0;
        const { data } = await http.get<ReviewsListResponse>(
          `/${p(packageName)}/reviews`,
          hasParams ? params : undefined,
        );
        return data;
      },

      async get(packageName, reviewId, translationLanguage?) {
        const params: Record<string, string> = {};
        if (translationLanguage) params["translationLanguage"] = translationLanguage;
        const hasParams = Object.keys(params).length > 0;
        const { data } = await http.get<Review>(
          `/${p(packageName)}/reviews/${p(reviewId)}`,
          hasParams ? params : undefined,
        );
        return data;
      },

      async reply(packageName, reviewId, replyText) {
        const body: ReviewReplyRequest = { replyText };
        const { data } = await http.post<ReviewReplyResponse>(
          `/${p(packageName)}/reviews/${p(reviewId)}:reply`,
          body,
        );
        return data;
      },
    },

    subscriptions: {
      async list(packageName, options?) {
        const params: Record<string, string> = {};
        if (options?.pageToken) params["pageToken"] = options.pageToken;
        if (options?.pageSize) params["pageSize"] = String(options.pageSize);
        const hasParams = Object.keys(params).length > 0;
        const { data } = await http.get<SubscriptionsListResponse>(
          `/${p(packageName)}/subscriptions`,
          hasParams ? params : undefined,
        );
        return data;
      },

      async get(packageName, productId) {
        const { data } = await http.get<Subscription>(
          `/${p(packageName)}/subscriptions/${p(productId)}`,
        );
        return data;
      },

      async create(packageName, body, productId?, regionsVersion?) {
        const params: Record<string, string> = {};
        if (productId) params["productId"] = productId;
        params["regionsVersion.version"] = regionsVersion || DEFAULT_REGIONS_VERSION;
        const path = `/${p(packageName)}/subscriptions?${new URLSearchParams(params).toString()}`;
        const { data } = await http.post<Subscription>(path, body);
        return data;
      },

      async update(packageName, productId, body, updateMask?, regionsVersion?, options?) {
        const params: Record<string, string> = {};
        if (updateMask) params["updateMask"] = updateMask;
        params["regionsVersion.version"] = regionsVersion || DEFAULT_REGIONS_VERSION;
        applyMutationOptions(params, options);
        const path = `/${p(packageName)}/subscriptions/${p(productId)}?${new URLSearchParams(params).toString()}`;
        const { data } = await http.patch<Subscription>(path, body);
        return data;
      },

      async delete(packageName, productId) {
        await http.delete(`/${p(packageName)}/subscriptions/${p(productId)}`);
      },

      async batchGet(packageName, productIds) {
        const params = new URLSearchParams();
        for (const id of productIds) params.append("productIds", id);
        const { data } = await http.get<SubscriptionsBatchGetResponse>(
          `/${p(packageName)}/subscriptions:batchGet?${params.toString()}`,
        );
        return data.subscriptions ?? [];
      },

      async batchUpdate(packageName, requests) {
        const { data } = await http.post<SubscriptionsBatchUpdateResponse>(
          `/${p(packageName)}/subscriptions:batchUpdate`,
          requests,
        );
        return data;
      },

      async activateBasePlan(packageName, productId, basePlanId, options?) {
        const { data } = await http.post<Subscription>(
          `/${p(packageName)}/subscriptions/${p(productId)}/basePlans/${p(basePlanId)}:activate`,
          options?.latencyTolerance ? { latencyTolerance: options.latencyTolerance } : undefined,
        );
        return data;
      },

      async deactivateBasePlan(packageName, productId, basePlanId, options?) {
        const { data } = await http.post<Subscription>(
          `/${p(packageName)}/subscriptions/${p(productId)}/basePlans/${p(basePlanId)}:deactivate`,
          options?.latencyTolerance ? { latencyTolerance: options.latencyTolerance } : undefined,
        );
        return data;
      },

      async deleteBasePlan(packageName, productId, basePlanId) {
        await http.delete(
          `/${p(packageName)}/subscriptions/${p(productId)}/basePlans/${p(basePlanId)}`,
        );
      },

      async migratePrices(packageName, productId, basePlanId, body) {
        await http.post(
          `/${p(packageName)}/subscriptions/${p(productId)}/basePlans/${p(basePlanId)}:migratePrices`,
          body,
        );
      },

      async batchMigratePrices(packageName, productId, body) {
        const { data } = await http.post<BatchMigratePricesResponse>(
          `/${p(packageName)}/subscriptions/${p(productId)}/basePlans:batchMigratePrices`,
          body,
        );
        return data;
      },

      async listOffers(packageName, productId, basePlanId, options?) {
        const params: Record<string, string> = {};
        if (options?.pageSize) params["pageSize"] = String(options.pageSize);
        if (options?.pageToken) params["pageToken"] = options.pageToken;
        const { data } = await http.get<OffersListResponse>(
          `/${p(packageName)}/subscriptions/${p(productId)}/basePlans/${p(basePlanId)}/offers`,
          Object.keys(params).length > 0 ? params : undefined,
        );
        return data;
      },

      async getOffer(packageName, productId, basePlanId, offerId) {
        const { data } = await http.get<SubscriptionOffer>(
          `/${p(packageName)}/subscriptions/${p(productId)}/basePlans/${p(basePlanId)}/offers/${p(offerId)}`,
        );
        return data;
      },

      async createOffer(packageName, productId, basePlanId, body, offerId?, regionsVersion?) {
        const params: Record<string, string> = {};
        if (offerId) params["offerId"] = offerId;
        params["regionsVersion.version"] = regionsVersion || DEFAULT_REGIONS_VERSION;
        const path = `/${p(packageName)}/subscriptions/${p(productId)}/basePlans/${p(basePlanId)}/offers?${new URLSearchParams(params).toString()}`;
        const { data } = await http.post<SubscriptionOffer>(path, body);
        return data;
      },

      async updateOffer(
        packageName,
        productId,
        basePlanId,
        offerId,
        body,
        updateMask?,
        regionsVersion?,
        options?,
      ) {
        const params: Record<string, string> = {};
        if (updateMask) params["updateMask"] = updateMask;
        params["regionsVersion.version"] = regionsVersion || DEFAULT_REGIONS_VERSION;
        applyMutationOptions(params, options);
        const path = `/${p(packageName)}/subscriptions/${p(productId)}/basePlans/${p(basePlanId)}/offers/${p(offerId)}?${new URLSearchParams(params).toString()}`;
        const { data } = await http.patch<SubscriptionOffer>(path, body);
        return data;
      },

      async deleteOffer(packageName, productId, basePlanId, offerId) {
        await http.delete(
          `/${p(packageName)}/subscriptions/${p(productId)}/basePlans/${p(basePlanId)}/offers/${p(offerId)}`,
        );
      },

      async activateOffer(packageName, productId, basePlanId, offerId, options?) {
        const { data } = await http.post<SubscriptionOffer>(
          `/${p(packageName)}/subscriptions/${p(productId)}/basePlans/${p(basePlanId)}/offers/${p(offerId)}:activate`,
          options?.latencyTolerance ? { latencyTolerance: options.latencyTolerance } : undefined,
        );
        return data;
      },

      async deactivateOffer(packageName, productId, basePlanId, offerId, options?) {
        const { data } = await http.post<SubscriptionOffer>(
          `/${p(packageName)}/subscriptions/${p(productId)}/basePlans/${p(basePlanId)}/offers/${p(offerId)}:deactivate`,
          options?.latencyTolerance ? { latencyTolerance: options.latencyTolerance } : undefined,
        );
        return data;
      },

      async batchUpdateBasePlanStates(packageName, productId, requests) {
        const { data } = await http.post<Subscription>(
          `/${p(packageName)}/subscriptions/${p(productId)}/basePlans:batchUpdateStates`,
          requests,
        );
        return data;
      },

      async batchGetOffers(packageName, productId, basePlanId, offerIds) {
        const { data } = await http.post<{ subscriptionOffers: SubscriptionOffer[] }>(
          `/${p(packageName)}/subscriptions/${p(productId)}/basePlans/${p(basePlanId)}/offers:batchGet`,
          { requests: offerIds.map((id) => ({ offerId: id })) },
        );
        return data;
      },

      async batchUpdateOffers(packageName, productId, basePlanId, requests) {
        const { data } = await http.post<{ subscriptionOffers: SubscriptionOffer[] }>(
          `/${p(packageName)}/subscriptions/${p(productId)}/basePlans/${p(basePlanId)}/offers:batchUpdate`,
          requests,
        );
        return data;
      },

      async batchUpdateOfferStates(packageName, productId, basePlanId, requests) {
        const { data } = await http.post<Subscription>(
          `/${p(packageName)}/subscriptions/${p(productId)}/basePlans/${p(basePlanId)}/offers:batchUpdateStates`,
          requests,
        );
        return data;
      },
    },

    inappproducts: {
      async list(packageName, options?) {
        // Note: maxResults and startIndex are deprecated and ignored by Google for inappproducts.list.
        // Server determines page size. Only token (pageToken) is supported for pagination.
        const params: Record<string, string> = {};
        if (options?.token) params["token"] = options.token;
        const hasParams = Object.keys(params).length > 0;
        const { data } = await http.get<InAppProductsListResponse>(
          `/${p(packageName)}/inappproducts`,
          hasParams ? params : undefined,
        );
        return data;
      },

      async get(packageName, sku) {
        const { data } = await http.get<InAppProduct>(`/${p(packageName)}/inappproducts/${p(sku)}`);
        return data;
      },

      async create(packageName, body, options?) {
        const params: Record<string, string> = {};
        if (options?.autoConvertMissingPrices) params["autoConvertMissingPrices"] = "true";
        const hasParams = Object.keys(params).length > 0;
        const path = hasParams
          ? `/${p(packageName)}/inappproducts?${new URLSearchParams(params).toString()}`
          : `/${p(packageName)}/inappproducts`;
        const { data } = await http.post<InAppProduct>(path, body);
        return data;
      },

      async update(packageName, sku, body, options?) {
        const params: Record<string, string> = {};
        if (options?.autoConvertMissingPrices) params["autoConvertMissingPrices"] = "true";
        if (options?.allowMissing) params["allowMissing"] = "true";
        if (options?.latencyTolerance) params["latencyTolerance"] = options.latencyTolerance;
        const hasParams = Object.keys(params).length > 0;
        const path = hasParams
          ? `/${p(packageName)}/inappproducts/${p(sku)}?${new URLSearchParams(params).toString()}`
          : `/${p(packageName)}/inappproducts/${p(sku)}`;
        const { data } = await http.put<InAppProduct>(path, body);
        return data;
      },

      async patch(packageName, sku, body, options?) {
        const params: Record<string, string> = {};
        if (options?.autoConvertMissingPrices) params["autoConvertMissingPrices"] = "true";
        if (options?.latencyTolerance) params["latencyTolerance"] = options.latencyTolerance;
        const hasParams = Object.keys(params).length > 0;
        const path = hasParams
          ? `/${p(packageName)}/inappproducts/${p(sku)}?${new URLSearchParams(params).toString()}`
          : `/${p(packageName)}/inappproducts/${p(sku)}`;
        const { data } = await http.patch<InAppProduct>(path, body);
        return data;
      },

      async delete(packageName, sku, options?) {
        const params: Record<string, string> = {};
        if (options?.latencyTolerance) params["latencyTolerance"] = options.latencyTolerance;
        const hasParams = Object.keys(params).length > 0;
        const path = hasParams
          ? `/${p(packageName)}/inappproducts/${p(sku)}?${new URLSearchParams(params).toString()}`
          : `/${p(packageName)}/inappproducts/${p(sku)}`;
        await http.delete(path);
      },

      async batchUpdate(packageName, requests) {
        const { data } = await http.post<InAppProductsBatchUpdateResponse>(
          `/${p(packageName)}/inappproducts:batchUpdate`,
          requests,
        );
        return data;
      },

      async batchGet(packageName, skus) {
        const params = new URLSearchParams();
        for (const sku of skus) params.append("sku", sku);
        const qs = params.toString();
        const { data } = await http.get<{ inappproduct: InAppProduct[] }>(
          `/${p(packageName)}/inappproducts:batchGet${qs ? `?${qs}` : ""}`,
        );
        return data.inappproduct ?? [];
      },

      async batchDelete(packageName, skus) {
        await http.post(`/${p(packageName)}/inappproducts:batchDelete`, {
          requests: skus.map((sku) => ({ packageName, sku })),
        });
      },
    },

    purchases: {
      async getProduct(packageName, productId, token) {
        const { data } = await http.get<ProductPurchase>(
          `/${p(packageName)}/purchases/products/${p(productId)}/tokens/${p(token)}`,
        );
        return data;
      },

      async acknowledgeProduct(packageName, productId, token, body?) {
        await http.post(
          `/${p(packageName)}/purchases/products/${p(productId)}/tokens/${p(token)}:acknowledge`,
          body,
        );
      },

      async consumeProduct(packageName, productId, token) {
        await http.post(
          `/${p(packageName)}/purchases/products/${p(productId)}/tokens/${p(token)}:consume`,
        );
      },

      async getSubscriptionV2(packageName, token) {
        const { data } = await http.get<SubscriptionPurchaseV2>(
          `/${p(packageName)}/purchases/subscriptionsv2/tokens/${p(token)}`,
        );
        return data;
      },

      async getSubscriptionV1(packageName, subscriptionId, token) {
        warnOnce(
          "GPC_DEP001",
          "purchases.subscriptions.get (v1) is deprecated by Google (shutdown Aug 2027). Use getSubscriptionV2() instead.",
        );
        const { data } = await http.get<SubscriptionPurchase>(
          `/${p(packageName)}/purchases/subscriptions/${p(subscriptionId)}/tokens/${p(token)}`,
        );
        return data;
      },

      async cancelSubscription(packageName, subscriptionId, token) {
        warnOnce(
          "GPC_DEP002",
          "purchases.subscriptions.cancel (v1) is deprecated by Google (May 2026, shutdown Aug 2028). Use cancelSubscriptionV2() instead.",
        );
        await http.post(
          `/${p(packageName)}/purchases/subscriptions/${p(subscriptionId)}/tokens/${p(token)}:cancel`,
        );
      },

      async deferSubscription(packageName, subscriptionId, token, body) {
        warnOnce(
          "GPC_DEP003",
          "purchases.subscriptions.defer (v1) is deprecated by Google (May 2026, shutdown Aug 2028). Use deferSubscriptionV2() instead.",
        );
        const { data } = await http.post<SubscriptionDeferResponse>(
          `/${p(packageName)}/purchases/subscriptions/${p(subscriptionId)}/tokens/${p(token)}:defer`,
          body,
        );
        return data;
      },

      async acknowledgeSubscription(packageName, subscriptionId, token, body?) {
        // Not deprecated: discovery rev 20261119 lists v1 acknowledge without a
        // deprecated flag and subscriptionsv2 has no acknowledge method.
        await http.post(
          `/${p(packageName)}/purchases/subscriptions/${p(subscriptionId)}/tokens/${p(token)}:acknowledge`,
          body ?? {},
        );
      },

      async revokeSubscriptionV2(packageName, token, body) {
        await http.post(
          `/${p(packageName)}/purchases/subscriptionsv2/tokens/${p(token)}:revoke`,
          body,
        );
      },

      async cancelSubscriptionV2(packageName, token, body) {
        await http.post(
          `/${p(packageName)}/purchases/subscriptionsv2/tokens/${p(token)}:cancel`,
          body,
        );
      },

      async activateOfferTargeting(packageName, token, offerId) {
        const body: ActivateOfferTargetingRequest = { offerId };
        await http.post(
          `/${p(packageName)}/purchases/subscriptionsv2/tokens/${p(token)}:activateOfferTargeting`,
          body,
        );
      },

      async deactivateOfferTargeting(packageName, token, offerId) {
        const body: DeactivateOfferTargetingRequest = { offerId };
        await http.post(
          `/${p(packageName)}/purchases/subscriptionsv2/tokens/${p(token)}:deactivateOfferTargeting`,
          body,
        );
      },

      async cancelPlanTransition(packageName, token, body) {
        await http.post(
          `/${p(packageName)}/purchases/subscriptionsv2/tokens/${p(token)}:cancelPlanTransition`,
          body,
        );
      },

      async schedulePlanTransition(packageName, token, body) {
        const { data } = await http.post<SchedulePlanTransitionResponse>(
          `/${p(packageName)}/purchases/subscriptionsv2/tokens/${p(token)}:schedulePlanTransition`,
          body,
        );
        return data;
      },

      async deferSubscriptionV2(packageName, token, body) {
        const { data } = await http.post<SubscriptionsV2DeferResponse>(
          `/${p(packageName)}/purchases/subscriptionsv2/tokens/${p(token)}:defer`,
          body,
        );
        return data;
      },

      async getProductV2(packageName, token) {
        const { data } = await http.get<ProductPurchaseV2>(
          `/${p(packageName)}/purchases/productsv2/tokens/${p(token)}`,
        );
        return data;
      },

      async listVoided(packageName, options?) {
        const params: Record<string, string> = {};
        if (options?.startTime) params["startTime"] = options.startTime;
        if (options?.endTime) params["endTime"] = options.endTime;
        if (options?.type !== undefined) params["type"] = String(options.type);
        if (options?.includeQuantityBasedPartialRefund)
          params["includeQuantityBasedPartialRefund"] = "true";
        if (options?.maxResults) params["maxResults"] = String(options.maxResults);
        if (options?.token) params["token"] = options.token;
        const hasParams = Object.keys(params).length > 0;
        const { data } = await http.get<VoidedPurchasesListResponse>(
          `/${p(packageName)}/purchases/voidedpurchases`,
          hasParams ? params : undefined,
        );
        return data;
      },
    },

    orders: {
      async get(packageName, orderId) {
        const { data } = await http.get<Order>(`/${p(packageName)}/orders/${p(orderId)}`);
        return data;
      },

      async batchGet(packageName, orderIds) {
        const params = new URLSearchParams();
        for (const id of orderIds) params.append("orderIds", id);
        const { data } = await http.get<BatchGetOrdersResponse>(
          `/${p(packageName)}/orders:batchGet?${params}`,
        );
        return data.orders ?? [];
      },

      async refund(packageName, orderId, options?) {
        const params: Record<string, string> = {};
        if (options?.revoke) params["revoke"] = "true";
        await http.post(
          `/${p(packageName)}/orders/${p(orderId)}:refund${Object.keys(params).length ? "?" + new URLSearchParams(params) : ""}`,
        );
      },

      async reviewRefund(packageName, orderId, body) {
        await http.post(`/${p(packageName)}/orders/${p(orderId)}:reviewrefund`, body);
      },
    },

    monetization: {
      async convertRegionPrices(packageName, price) {
        const { data } = await http.post<ConvertRegionPricesResponse>(
          `/${p(packageName)}/pricing:convertRegionPrices`,
          price,
        );
        return data;
      },
    },

    testers: {
      async get(packageName, editId, track) {
        const { data } = await http.get<Testers>(
          `/${p(packageName)}/edits/${p(editId)}/testers/${p(track)}`,
        );
        return data;
      },

      async update(packageName, editId, track, testersData) {
        const { data } = await http.put<Testers>(
          `/${p(packageName)}/edits/${p(editId)}/testers/${p(track)}`,
          testersData,
        );
        return data;
      },

      async patch(packageName, editId, track, testersData) {
        const { data } = await http.patch<Testers>(
          `/${p(packageName)}/edits/${p(editId)}/testers/${p(track)}`,
          testersData,
        );
        return data;
      },
    },

    deobfuscation: {
      async upload(packageName, editId, versionCode, filePath, fileType?) {
        const deobType = fileType || "proguard";
        const { data } = await http.upload<DeobfuscationUploadResponse>(
          `/${p(packageName)}/edits/${p(editId)}/apks/${p(String(versionCode))}/deobfuscationFiles/${p(deobType)}`,
          filePath,
          "application/octet-stream",
        );
        if (!data.deobfuscationFile) {
          throw new PlayApiError(
            "Upload succeeded but no deobfuscation file data returned",
            "API_EMPTY_RESPONSE",
            200,
            "This is unexpected. Retry the upload or contact Google Play support if the issue persists.",
          );
        }
        return data.deobfuscationFile;
      },
    },

    appRecovery: {
      async list(packageName, versionCode?) {
        const params: Record<string, string> = {};
        if (versionCode !== undefined) params["versionCode"] = String(versionCode);
        const hasParams = Object.keys(params).length > 0;
        const { data } = await http.get<AppRecoveriesListResponse>(
          `/${p(packageName)}/appRecoveries`,
          hasParams ? params : undefined,
        );
        return data.recoveryActions ?? [];
      },

      async cancel(packageName, appRecoveryId) {
        await http.post(`/${p(packageName)}/appRecoveries/${p(appRecoveryId)}:cancel`);
      },

      async deploy(packageName, appRecoveryId) {
        await http.post(`/${p(packageName)}/appRecoveries/${p(appRecoveryId)}:deploy`);
      },

      async create(packageName, request) {
        const { data } = await http.post<AppRecoveryAction>(
          `/${p(packageName)}/appRecoveries`,
          request,
        );
        return data;
      },

      async addTargeting(packageName, appRecoveryId, targeting) {
        const { data } = await http.post<AppRecoveryAction>(
          `/${p(packageName)}/appRecoveries/${p(appRecoveryId)}:addTargeting`,
          { targetingUpdate: targeting },
        );
        return data;
      },
    },

    externalTransactions: {
      async create(packageName, body, externalTransactionId) {
        const { data } = await http.post<ExternalTransaction>(
          `/${p(packageName)}/externalTransactions?externalTransactionId=${encodeURIComponent(externalTransactionId)}`,
          body,
        );
        return data;
      },

      async get(packageName, transactionId) {
        const { data } = await http.get<ExternalTransaction>(
          `/${p(packageName)}/externalTransactions/${p(transactionId)}`,
        );
        return data;
      },

      async refund(packageName, transactionId, refundData) {
        const { data } = await http.post<ExternalTransaction>(
          `/${p(packageName)}/externalTransactions/${p(transactionId)}:refund`,
          refundData,
        );
        return data;
      },
    },

    deviceTiers: {
      async list(packageName) {
        const { data } = await http.get<DeviceTierConfigsListResponse>(
          `/${p(packageName)}/deviceTierConfigs`,
        );
        return data.deviceTierConfigs ?? [];
      },

      async get(packageName, configId) {
        const { data } = await http.get<DeviceTierConfig>(
          `/${p(packageName)}/deviceTierConfigs/${p(configId)}`,
        );
        return data;
      },

      async create(packageName, config, options?) {
        const qs = options?.allowUnknownDevices ? "?allowUnknownDevices=true" : "";
        const { data } = await http.post<DeviceTierConfig>(
          `/${p(packageName)}/deviceTierConfigs${qs}`,
          config,
        );
        return data;
      },
    },

    oneTimeProducts: {
      async list(packageName, options?) {
        const params: Record<string, string> = {};
        if (options?.pageToken) params["pageToken"] = options.pageToken;
        if (options?.pageSize) params["pageSize"] = String(options.pageSize);
        const hasParams = Object.keys(params).length > 0;
        const { data } = await http.get<OneTimeProductsListResponse>(
          `/${p(packageName)}/oneTimeProducts`,
          hasParams ? params : undefined,
        );
        return data;
      },

      async get(packageName, productId) {
        const { data } = await http.get<OneTimeProduct>(
          `/${p(packageName)}/oneTimeProducts/${p(productId)}`,
        );
        return data;
      },

      async create(packageName, body, regionsVersion?) {
        // Official API has no POST create -- use PATCH with allowMissing=true.
        // The PATCH route is lowercase `onetimeproducts` (androidpublisher discovery rev 20260826:
        // monetization.onetimeproducts.patch), while get/list/delete/batch* stay camelCase
        // `oneTimeProducts`. Google routes case-sensitively -- camelCase here returns an HTML 404.
        const productId = body.productId;
        if (!productId)
          throw new PlayApiError(
            "productId is required to create a one-time product",
            "API_INVALID_INPUT",
            0,
            "Provide a productId when creating a one-time product.",
          );
        const params = new URLSearchParams({
          "regionsVersion.version": regionsVersion || DEFAULT_REGIONS_VERSION,
          allowMissing: "true",
        });
        const { data } = await http.patch<OneTimeProduct>(
          `/${p(packageName)}/onetimeproducts/${p(productId)}?${params.toString()}`,
          body,
        );
        return data;
      },

      async update(packageName, productId, body, updateMask?, regionsVersion?, options?) {
        const params: Record<string, string> = {};
        if (updateMask) params["updateMask"] = updateMask;
        params["regionsVersion.version"] = regionsVersion || DEFAULT_REGIONS_VERSION;
        applyMutationOptions(params, options);
        // Lowercase `onetimeproducts` -- see create() above (discovery rev 20260826).
        const path = `/${p(packageName)}/onetimeproducts/${p(productId)}?${new URLSearchParams(params).toString()}`;
        const { data } = await http.patch<OneTimeProduct>(path, body);
        return data;
      },

      async delete(packageName, productId) {
        await http.delete(`/${p(packageName)}/oneTimeProducts/${p(productId)}`);
      },

      async listOffers(packageName, productId, purchaseOptionId = "-", options?) {
        const params = new URLSearchParams();
        if (options?.pageSize) params.set("pageSize", String(options.pageSize));
        if (options?.pageToken) params.set("pageToken", options.pageToken);
        const qs = params.toString();
        const { data } = await http.get<OneTimeOffersListResponse>(
          `/${p(packageName)}/oneTimeProducts/${p(productId)}/purchaseOptions/${p(purchaseOptionId)}/offers${qs ? `?${qs}` : ""}`,
        );
        return data;
      },

      // Single-element `offers:batchGet` -- Google publishes no singular GET.
      async getOffer(packageName, productId, purchaseOptionId, offerId) {
        requireConcretePurchaseOption(purchaseOptionId, "get");
        const { data } = await http.post<{ oneTimeProductOffers?: OneTimeOffer[] }>(
          `/${p(packageName)}/oneTimeProducts/${p(productId)}/purchaseOptions/${p(purchaseOptionId)}/offers:batchGet`,
          { requests: [{ packageName, productId, purchaseOptionId, offerId }] },
        );
        const offer = data.oneTimeProductOffers?.[0];
        if (!offer) {
          throw new PlayApiError(
            `One-time product offer "${offerId}" was not found`,
            "API_NOT_FOUND",
            404,
            `List the offers for "${productId}" to check the offer and purchase option IDs.`,
          );
        }
        return offer;
      },

      // Single-element `offers:batchUpdate` with allowMissing -- Google publishes no singular
      // POST create; the batch update endpoint creates the offer when it does not exist.
      async createOffer(packageName, productId, purchaseOptionId, body, regionsVersion?) {
        requireConcretePurchaseOption(purchaseOptionId, "create");
        if (!body.offerId) {
          throw new PlayApiError(
            "offerId is required to create a one-time product offer",
            "API_INVALID_INPUT",
            0,
            "Provide an offerId in the offer payload.",
          );
        }
        // batchUpdate + allowMissing is an upsert: without this probe a create would
        // silently overwrite an existing offer.
        let existing: OneTimeOffer | undefined;
        try {
          const { data: probe } = await http.post<{ oneTimeProductOffers?: OneTimeOffer[] }>(
            `/${p(packageName)}/oneTimeProducts/${p(productId)}/purchaseOptions/${p(purchaseOptionId)}/offers:batchGet`,
            { requests: [{ packageName, productId, purchaseOptionId, offerId: body.offerId }] },
          );
          existing = probe.oneTimeProductOffers?.[0];
        } catch (error) {
          // A 404 means the offer (or its purchase option) is not there yet -- proceed.
          const notFound =
            error instanceof PlayApiError &&
            (error.statusCode === 404 || error.code === "API_NOT_FOUND");
          if (!notFound) throw error;
        }
        if (existing) {
          throw new PlayApiError(
            `One-time product offer "${body.offerId}" already exists`,
            "API_ALREADY_EXISTS",
            409,
            "Use `one-time-products offers update` to change an existing offer.",
          );
        }
        const offer = { ...body, packageName, productId, purchaseOptionId };
        const { data } = await http.post<{ oneTimeProductOffers?: OneTimeOffer[] }>(
          `/${p(packageName)}/oneTimeProducts/${p(productId)}/purchaseOptions/${p(purchaseOptionId)}/offers:batchUpdate`,
          {
            requests: [
              {
                oneTimeProductOffer: offer,
                // updateMask is ignored when allowMissing creates the offer, but the
                // discovery doc marks it required on every request.
                updateMask: otpOfferUpdateMask(offer),
                regionsVersion: { version: regionsVersion || DEFAULT_REGIONS_VERSION },
                allowMissing: true,
              },
            ],
          },
        );
        const created = data.oneTimeProductOffers?.[0];
        if (!created) {
          throw new PlayApiError(
            `Google returned no offer for "${body.offerId}"`,
            "API_SERVER_ERROR",
            0,
            "Retry the create, then list the product's offers to confirm whether it was written.",
          );
        }
        return created;
      },

      // Single-element `offers:batchUpdate` -- Google publishes no singular PATCH.
      async updateOffer(
        packageName,
        productId,
        purchaseOptionId,
        offerId,
        body,
        updateMask?,
        regionsVersion?,
        options?,
      ) {
        requireConcretePurchaseOption(purchaseOptionId, "update");
        const offer = { ...body, packageName, productId, purchaseOptionId, offerId };
        const request: {
          oneTimeProductOffer: Partial<OneTimeOffer>;
          updateMask: string;
          regionsVersion: { version: string };
          allowMissing?: boolean;
          latencyTolerance?: string;
        } = {
          oneTimeProductOffer: offer,
          updateMask: updateMask || otpOfferUpdateMask(offer),
          regionsVersion: { version: regionsVersion || DEFAULT_REGIONS_VERSION },
        };
        if (options?.allowMissing) request.allowMissing = true;
        if (options?.latencyTolerance) request.latencyTolerance = options.latencyTolerance;
        const { data } = await http.post<{ oneTimeProductOffers?: OneTimeOffer[] }>(
          `/${p(packageName)}/oneTimeProducts/${p(productId)}/purchaseOptions/${p(purchaseOptionId)}/offers:batchUpdate`,
          { requests: [request] },
        );
        const updated = data.oneTimeProductOffers?.[0];
        if (!updated) {
          throw new PlayApiError(
            `Google returned no offer for "${offerId}"`,
            "API_SERVER_ERROR",
            0,
            "Retry the update, then list the product's offers to confirm whether it was written.",
          );
        }
        return updated;
      },

      // Single-element `offers:batchDelete` -- Google publishes no singular DELETE.
      async deleteOffer(packageName, productId, purchaseOptionId, offerId) {
        requireConcretePurchaseOption(purchaseOptionId, "delete");
        await http.post(
          `/${p(packageName)}/oneTimeProducts/${p(productId)}/purchaseOptions/${p(purchaseOptionId)}/offers:batchDelete`,
          { requests: [{ packageName, productId, purchaseOptionId, offerId }] },
        );
      },

      async batchGet(packageName, productIds) {
        const params = new URLSearchParams();
        for (const id of productIds) params.append("productIds", id);
        const { data } = await http.get<{ oneTimeProducts: OneTimeProduct[] }>(
          `/${p(packageName)}/oneTimeProducts:batchGet?${params.toString()}`,
        );
        return data.oneTimeProducts ?? [];
      },

      async batchUpdate(packageName, requests) {
        const { data } = await http.post<{ oneTimeProducts: OneTimeProduct[] }>(
          `/${p(packageName)}/oneTimeProducts:batchUpdate`,
          requests,
        );
        return data;
      },

      async batchDelete(packageName, productIds) {
        await http.post(`/${p(packageName)}/oneTimeProducts:batchDelete`, {
          requests: productIds.map((id) => ({ productId: id })),
        });
      },

      // Purchase option batch operations
      async batchDeletePurchaseOptions(packageName, productId, requests) {
        await http.post(
          `/${p(packageName)}/oneTimeProducts/${p(productId)}/purchaseOptions:batchDelete`,
          { requests },
        );
      },

      async batchUpdatePurchaseOptionStates(packageName, productId, requests) {
        const { data } = await http.post<{ oneTimeProducts: OneTimeProduct[] }>(
          `/${p(packageName)}/oneTimeProducts/${p(productId)}/purchaseOptions:batchUpdateStates`,
          { requests },
        );
        return data;
      },

      // Offer lifecycle
      async activateOffer(packageName, productId, purchaseOptionId, offerId) {
        const { data } = await http.post<OneTimeOffer>(
          `/${p(packageName)}/oneTimeProducts/${p(productId)}/purchaseOptions/${p(purchaseOptionId)}/offers/${p(offerId)}:activate`,
        );
        return data;
      },

      async deactivateOffer(packageName, productId, purchaseOptionId, offerId) {
        const { data } = await http.post<OneTimeOffer>(
          `/${p(packageName)}/oneTimeProducts/${p(productId)}/purchaseOptions/${p(purchaseOptionId)}/offers/${p(offerId)}:deactivate`,
        );
        return data;
      },

      // Offer batch operations
      async cancelOffer(packageName, productId, purchaseOptionId, offerId, latencyTolerance?) {
        const body = latencyTolerance ? { latencyTolerance } : {};
        const { data } = await http.post<OneTimeOffer>(
          `/${p(packageName)}/oneTimeProducts/${p(productId)}/purchaseOptions/${p(purchaseOptionId)}/offers/${p(offerId)}:cancel`,
          body,
        );
        return data;
      },

      async batchGetOffers(packageName, productId, purchaseOptionId, requests) {
        const { data } = await http.post<{ oneTimeProductOffers: OneTimeOffer[] }>(
          `/${p(packageName)}/oneTimeProducts/${p(productId)}/purchaseOptions/${p(purchaseOptionId)}/offers:batchGet`,
          { requests },
        );
        return data;
      },

      async batchUpdateOffers(packageName, productId, purchaseOptionId, requests) {
        const { data } = await http.post<{ oneTimeProductOffers: OneTimeOffer[] }>(
          `/${p(packageName)}/oneTimeProducts/${p(productId)}/purchaseOptions/${p(purchaseOptionId)}/offers:batchUpdate`,
          { requests },
        );
        return data;
      },

      async batchUpdateOfferStates(packageName, productId, purchaseOptionId, requests) {
        const { data } = await http.post<{ oneTimeProductOffers: OneTimeOffer[] }>(
          `/${p(packageName)}/oneTimeProducts/${p(productId)}/purchaseOptions/${p(purchaseOptionId)}/offers:batchUpdateStates`,
          { requests },
        );
        return data;
      },

      async batchDeleteOffers(packageName, productId, purchaseOptionId, requests) {
        await http.post(
          `/${p(packageName)}/oneTimeProducts/${p(productId)}/purchaseOptions/${p(purchaseOptionId)}/offers:batchDelete`,
          { requests },
        );
      },
    },

    internalAppSharing: {
      async uploadBundle(packageName, bundlePath) {
        const { data } = await http.uploadInternal<InternalAppSharingArtifact>(
          `/${p(packageName)}/artifacts/bundle`,
          bundlePath,
          "application/octet-stream",
        );
        return data;
      },

      async uploadApk(packageName, apkPath) {
        const { data } = await http.uploadInternal<InternalAppSharingArtifact>(
          `/${p(packageName)}/artifacts/apk`,
          apkPath,
          "application/vnd.android.package-archive",
        );
        return data;
      },
    },

    generatedApks: {
      async list(packageName, versionCode) {
        const { data } = await http.get<GeneratedApksListResponse>(
          `/${p(packageName)}/generatedApks/${p(String(versionCode))}`,
        );
        return data.generatedApks ?? [];
      },

      async download(packageName, versionCode, downloadId) {
        return http.download(
          `/${p(packageName)}/generatedApks/${p(String(versionCode))}/downloads/${p(downloadId)}:download`,
        );
      },
    },

    systemApks: {
      async create(packageName, versionCode, variant) {
        const { data } = await http.post<SystemApkVariant>(
          `/${p(packageName)}/systemApks/${p(String(versionCode))}/variants`,
          variant,
        );
        return data;
      },

      async list(packageName, versionCode) {
        const { data } = await http.get<{ variants: SystemApkVariant[] }>(
          `/${p(packageName)}/systemApks/${p(String(versionCode))}/variants`,
        );
        return data;
      },

      async get(packageName, versionCode, variantId) {
        const { data } = await http.get<SystemApkVariant>(
          `/${p(packageName)}/systemApks/${p(String(versionCode))}/variants/${p(String(variantId))}`,
        );
        return data;
      },

      async download(packageName, versionCode, variantId) {
        return http.download(
          `/${p(packageName)}/systemApks/${p(String(versionCode))}/variants/${p(String(variantId))}:download`,
        );
      },
    },

    // --- App Signing (self-hosted Cloud KMS only) -------------------------
    // The `{name}` path parameter is "either package name or app ID of the app"
    // per the discovery doc, so the package name GPC already resolves is valid.
    appSigning: {
      async enroll(packageName, request) {
        const { data } = await http.post<EnrollAppResponse>(
          `/${p(packageName)}/appSigning:enrollApp`,
          request,
        );
        return data;
      },

      async rotateKey(packageName, request) {
        const { data } = await http.post<RotateAppSigningKeyResponse>(
          `/${p(packageName)}/appSigning:rotateAppSigningKey`,
          request,
        );
        return data;
      },
    },
  };
}
