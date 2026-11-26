export type Language = 'en' | 'ar' | 'om' | 'am';

export interface LanguageInfo {
  code: Language;
  name: string; // Native name
  dir: 'ltr' | 'rtl';
}

export const SUPPORTED_LANGUAGES: LanguageInfo[] = [
  { code: 'en', name: 'English', dir: 'ltr' },
  { code: 'ar', name: 'العربية', dir: 'rtl' },
  { code: 'om', name: 'Afaan Oromoo', dir: 'ltr' },
  { code: 'am', name: 'አማርኛ', dir: 'ltr' },
];

export interface Translations {
  // Navigation & Header
  nav: {
    skipToContent: string;
    menu: string;
    overview: string;
    nationalMap: string;
    citizen: string;
    institution: string;
    technician: string;
    verifier: string;
    funder: string;
    backToOverview: string;
    getStarted: string;
    selectLanguage: string;
    settings: string;
    themeToggle: string;
  };

  // Common UI elements
  common: {
    appName: string;
    tagline: string;
    loading: string;
    submitting: string;
    save: string;
    cancel: string;
    confirm: string;
    close: string;
    search: string;
    filter: string;
    viewOnSolana: string;
    ticket: string;
    status: string;
    date: string;
    location: string;
    coordinates: string;
    flowRate: string;
    litersPerMin: string;
    all: string;
    actions: string;
    notes: string;
    evidenceHash: string;
    error: string;
    success: string;
    warning: string;
    verifiedBadge: string;
    disputedBadge: string;
    inProgressBadge: string;
    repairedBadge: string;
    notAvailable: string;
  };

  // Incident & Breakage Categories
  categories: {
    pumpFailure: string;
    pipeLeak: string;
    contamination: string;
    electrical: string;
    structural: string;
  };

  // Incident Statuses
  statuses: {
    reported: string;
    corroborating: string;
    accepted: string;
    assigned: string;
    repairClaimed: string;
    underVerification: string;
    verified: string;
    disputed: string;
    closed: string;
    held: string;
    released: string;
  };

  // Landing Page
  landing: {
    heroTitle: string;
    heroSubtitle: string;
    explorePlatform: string;
    howItWorks: string;
    launchPortals: string;
    problemTitle: string;
    problemSubtitle: string;
    gapReportTitle: string;
    gapReportDesc: string;
    gapAcceptTitle: string;
    gapAcceptDesc: string;
    gapRepairTitle: string;
    gapRepairDesc: string;
    gapProveTitle: string;
    gapProveDesc: string;
    gapNote: string;
    proofTitle: string;
    proofSubtitle: string;
    statusClaimedTitle: string;
    statusClaimedDesc: string;
    statusVerificationTitle: string;
    statusVerificationDesc: string;
    statusResolvedTitle: string;
    statusResolvedDesc: string;
    step1Title: string;
    step1Desc: string;
    step2Title: string;
    step2Desc: string;
    step3Title: string;
    step3Desc: string;
    step4Title: string;
    step4Desc: string;
    step5Title: string;
    step5Desc: string;
    step6Title: string;
    step6Desc: string;
    step7Title: string;
    step7Desc: string;
    rolesTitle: string;
    whatTheyDo: string;
    whatTheyCantDo: string;
    openRolePortal: string;
    roleCitizensTitle: string;
    roleCitizensDesc: string;
    roleCitizensDo: string;
    roleCitizensCant: string;
    roleInstitutionsTitle: string;
    roleInstitutionsDesc: string;
    roleInstitutionsDo: string;
    roleInstitutionsCant: string;
    roleTechniciansTitle: string;
    roleTechniciansDesc: string;
    roleTechniciansDo: string;
    roleTechniciansCant: string;
    roleVerifiersTitle: string;
    roleVerifiersDesc: string;
    roleVerifiersDo: string;
    roleVerifiersCant: string;
    roleFundersTitle: string;
    roleFundersDesc: string;
    roleFundersDo: string;
    roleFundersCant: string;
    fundingTitle: string;
    fundingSubtitle: string;
    cond1: string;
    cond2: string;
    cond3: string;
    demoEscrow: string;
    released: string;
    held: string;
    fundsReleasedDesc: string;
    fundsHeldDesc: string;
    impactTitle: string;
    demoDataNotice: string;
    funnelReported: string;
    funnelAccepted: string;
    funnelClaimed: string;
    funnelVerified: string;
    repairsClaimedNotProven: string;
    ctaTitle: string;
    talkToTeam: string;
  };

  // Citizen Portal
  citizen: {
    title: string;
    subtitle: string;
    trackerTitle: string;
    trackerSubtitle: string;
    filterAll: string;
    filterRepaired: string;
    filterDisputed: string;
    filterInProgress: string;
    noComplaintsMatch: string;
    issueReported: string;
    stepperComplaint: string;
    stepperComplaintDesc: string;
    stepperCorroboration: string;
    stepperCorroboratedCount: string;
    stepperAwaitingCorroboration: string;
    stepperInstitution: string;
    stepperPendingIntake: string;
    stepperTechnician: string;
    stepperPendingDispatch: string;
    restorationConfirmedTitle: string;
    flowRateLabel: string;
    verifiedByLabel: string;
    partsReplacedLabel: string;
    statusRestoredClosed: string;
    cryptographicAttestationLabel: string;
    solanaExplorerDevnetLink: string;
    repairRejectedTitle: string;
    zeroOutputLabel: string;
    rejectionReasonLabel: string;
    antiCollusionProtection: string;
    workOrderReturnedNotice: string;
    claimSubmittedTitle: string;
    awaitingStep6Desc: string;
    flagDisputeButton: string;
    disputePromptMessage: string;
    confirmCorroborateButton: string;
    reportFormTitle: string;
    reportFormSubtitle: string;
    fullNameLabel: string;
    fullNamePlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    ageLabel: string;
    agePlaceholder: string;
    kebeleLabel: string;
    kebelePlaceholder: string;
    fanIdLabel: string;
    fanIdPlaceholder: string;
    fanIdHelp: string;
    optionalBadge: string;
    defaultDescription: string;
    waterPointCodeLabel: string;
    categoryLabel: string;
    fieldGpsLabel: string;
    gpsAcquiring: string;
    gpsLocked: string;
    gpsCaptureButton: string;
    capturePhotoLabel: string;
    photoAttached: string;
    descriptionLabel: string;
    submitReportButton: string;
    corroborateTitle: string;
    corroborateSubtitle: string;
    corroborationsCount: string;
    corroborationLoggedMessage: string;
    disputeLoggedMessage: string;
  };

  // Institution Portal
  institution: {
    title: string;
    subtitle: string;
    statusLabel: string;
    corroboratedByResidents: string;
    responsibleEntityLabel: string;
    assignedTechLabel: string;
    acceptResponsibilityButton: string;
    dispatchTechnicianTitle: string;
    dispatchTechnicianSubtitle: string;
    selectTechnicianLabel: string;
    techOption1: string;
    techOption2: string;
    dispatchButton: string;
    acceptedMessage: string;
    dispatchedMessage: string;
  };

  // Technician Portal
  technician: {
    title: string;
    subtitle: string;
    noWorkOrders: string;
    claimSubmittedAwaiting: string;
    activeWorkOrder: string;
    partsReplacedLabel: string;
    workDescriptionLabel: string;
    submitClaimButton: string;
    claimHashLabel: string;
    completedAtLabel: string;
    claimSuccessMessage: string;
    defaultPartsReplaced: string;
    defaultWorkDescription: string;
  };

  // Verifier Portal
  verifier: {
    title: string;
    subtitle: string;
    antiCollusionTitle: string;
    antiCollusionDesc: string;
    noRepairsAwaiting: string;
    verifiedWaterFlowing: string;
    disputedWaterNotFlowing: string;
    fieldInspectionRequired: string;
    technicianClaimLabel: string;
    claimHashLabel: string;
    measuredFlowRateLabel: string;
    gpsProximityValidationLabel: string;
    testDeviceGpsButton: string;
    inFieldProximityVerified: string;
    recordVideoProofLabel: string;
    videoAttached: string;
    fieldNotesLabel: string;
    defaultVerificationNotes: string;
    defaultDisputeNotes: string;
    confirmRestorationButton: string;
    disputeClaimButton: string;
    independentAttestationRecorded: string;
    disputeRecordedTitle: string;
    verifiedByLabel: string;
    flowRateLabel: string;
    solanaAttestationConfirmed: string;
    viewOnSolanaExplorer: string;
  };

  // Funder Portal
  funder: {
    title: string;
    subtitle: string;
    milestoneEscrowContract: string;
    grantTitle: string;
    lockedAmountLabel: string;
    funderLabel: string;
    fundsReleasedBadge: string;
    heldInEscrowBadge: string;
    milestoneConditionsTitle: string;
    condRepairEvidence: string;
    condIndependentProof: string;
    condZeroDisputes: string;
    executeReleaseButton: string;
    executingSolanaRelease: string;
    releaseBlockedPrefix: string;
    solanaReleaseSuccess: string;
    viewReleaseOnSolana: string;
  };

  // Public Timeline
  timeline: {
    title: string;
    subtitle: string;
    liveLedger: string;
    loading: string;
    noIncidents: string;
    ticketCodeReporter: string;
    restorationLifecycleEvents: string;
    evidenceSha256Digest: string;
  };

  // Ethiopia Geographic Map
  map: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    searching: string;
    noResults: string;
    autoGps: string;
    layersTitle: string;
    layerWaterPoints: string;
    layerBoundaries: string;
    layerHydrology: string;
    layerFacilities: string;
    proximity: string;
    proximityAll: string;
    nationalView: string;
    basemap: string;
    tileDark: string;
    tileStreet: string;
    pickerModeOn: string;
    pickerModeOff: string;
    pickerInstruction: string;
    selectedLocationTitle: string;
    useSelectedPosition: string;
    resolvingHierarchy: string;
    reverseGeocodedLocation: string;
    regionLabel: string;
    zoneLabel: string;
    woredaLabel: string;
    kebeleLabel: string;
    directWoreda: string;
    boundaryPending: string;
    nearbyLabel: string;
    adminExceptionNote: string;
    sourceLabel: string;
    coverageAssessmentTitle: string;
    coverageAssessmentButton: string;
    datasetProvenance: string;
    unOchaCoverage: string;
    osmCoverage: string;
    limitationsNotice: string;
    regionsAndCities: string;
    zonesSubCities: string;
    woredasMapped: string;
    nationalReach: string;
    integratedSources: string;
    licenseLabel: string;
    versionLabel: string;
    importLabel: string;
    coverageLabel: string;
    recognizedExceptions: string;
    knownLimitations: string;
    repairNeeded: string;
    operational: string;
    directions: string;
  };

  // Settings & Theme
  settings: {
    title: string;
    subtitle: string;
    themeSectionTitle: string;
    themeSectionDesc: string;
    themeLight: string;
    themeLightDesc: string;
    themeDark: string;
    themeDarkDesc: string;
    themeSystem: string;
    themeSystemDesc: string;
    languageSectionTitle: string;
    languageSectionDesc: string;
    systemInfoTitle: string;
    versionLabel: string;
    networkLabel: string;
    storageLabel: string;
    storageActive: string;
    themeChangedNotice: string;
    activeThemeBadge: string;
    currentlyActive: string;
  };

  // Footer
  footer: {
    aboutText: string;
    rolePortalsTitle: string;
    citizenReportingLink: string;
    institutionDispatchLink: string;
    technicianEvidenceLink: string;
    independentVerificationLink: string;
    funderEscrowLink: string;
    platformTitle: string;
    homeOverviewLink: string;
    contactTeamLink: string;
    solanaNetworkLink: string;
    settingsLink: string;
  };
}