export type UserRole = 'WORKER' | 'CUSTOMER' | 'ADMIN';

export interface User {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  role: UserRole;
  isActive: boolean;
  isSample: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SkillItem {
  id: string;
  name: string;
  category: string;
  yearsUsed?: number;
}

export interface ProfileCompletion {
  percentage: number;
  completedItems: string[];
  missingItems: string[];
  nextActions: string[];
}

export interface WorkerProfile {
  id: string;
  userId: string;
  workerCode: string;
  profession: string;
  profilePhotoUrl: string | null;
  specializations: string[];
  preferredCategories: string[];
  previousExperience: string;
  certifications: string;
  experienceYears: number;
  city: string;
  district: string;
  area: string;
  state: string;
  serviceRadiusKm: number;
  bio: string;
  dailyRateMin: number | null;
  dailyRateMax: number | null;
  availabilityStatus: 'AVAILABLE' | 'BUSY' | 'UNAVAILABLE';
  preferredWorkingHours: string;
  preferredEmploymentType: 'DAILY_WAGE' | 'CONTRACT' | 'PROJECT_BASED' | 'FULL_TIME';
  preferredLanguage: string;
  showPhonePublicly: boolean;
  showEmailPublicly: boolean;
  publicLocationLevel: 'CITY_ONLY' | 'CITY_AREA';
  isProfilePublic: boolean;
  profileViews: number;
  verificationStatus: 'UNVERIFIED' | 'PENDING' | 'VERIFIED' | 'REJECTED';
  kaamScore: number;
  kaamScoreBreakdown: Record<string, number>;
  skills?: SkillItem[];
}

export interface ProjectMedia {
  id: string;
  imageUrl: string;
  mediaType: string;
  stage: 'BEFORE' | 'AFTER' | 'GENERAL';
  caption: string;
  createdAt: string;
}

export interface PortfolioProject {
  id: string;
  workerProfileId: string;
  title: string;
  category: string;
  description: string;
  skillsDemonstrated: string[];
  location: string;
  completionDate: string;
  duration: string;
  isAiAssisted: boolean;
  provenance: 'SELF_REPORTED' | 'CUSTOMER_CONFIRMED';
  createdAt: string;
  updatedAt: string;
  media: ProjectMedia[];
}

export interface WorkerMilestoneBadge {
  id: string;
  label: string;
  description: string;
}

export interface WorkerEarningsSummary {
  totalEarnings: number;
  thisMonthEarnings: number;
  lastMonthEarnings: number;
  monthlyChangePercent: number;
  completedJobsCount: number;
  entries: Array<{
    assignmentId: string;
    jobId: string;
    jobTitle: string;
    city: string;
    budgetType: string;
    amount: number;
    completedAt: string;
  }>;
}

export interface WorkerDashboardData {
  workerCode: string;
  fullName: string;
  profession: string;
  isProfilePublic: boolean;
  availabilityStatus: 'AVAILABLE' | 'BUSY' | 'UNAVAILABLE';
  verificationStatus: 'UNVERIFIED' | 'PENDING' | 'VERIFIED' | 'REJECTED';
  kaamScore: number;
  badges?: WorkerMilestoneBadge[];
  profileCompletion: ProfileCompletion;
  stats: {
    totalPortfolioProjects: number;
    totalCompletedJobs: number;
    availableJobsCount?: number;
    applicationsSubmitted?: number;
    pendingApplications: number;
    shortlistedApplications?: number;
    acceptedApplications?: number;
    rejectedApplications?: number;
    profileViews: number;
    averageRating: number | null;
    reviewCount: number;
  };
  recentApplicationUpdates?: Array<{
    applicationId: string;
    jobId: string;
    jobTitle: string;
    status: string;
    updatedAt: string;
  }>;
  recentActivity: Array<{
    type: string;
    title: string;
    timestamp: string;
  }>;
}

export interface PublicWorkerProfile {
  workerCode: string;
  fullName: string;
  isSample: boolean;
  profession: string;
  profilePhotoUrl: string | null;
  specializations: string[];
  experienceYears: number;
  badges?: WorkerMilestoneBadge[];
  previousExperience: string;
  certifications: string;
  bio: string;
  location: {
    city: string;
    area: string | null;
    district: string | null;
    state: string;
    serviceRadiusKm: number;
    visibilityLevel: 'CITY_ONLY' | 'CITY_AREA';
  };
  availability: {
    status: 'AVAILABLE' | 'BUSY' | 'UNAVAILABLE';
    preferredWorkingHours: string;
    preferredEmploymentType: string;
  };
  contact: {
    phone: string | null;
    email: string | null;
    showPhonePublicly: boolean;
    showEmailPublicly: boolean;
  };
  verification: {
    status: 'UNVERIFIED' | 'PENDING' | 'VERIFIED' | 'REJECTED';
    provenanceNote: string;
  };
  kaamScore: number;
  completedJobsCount: number;
  averageRating: number | null;
  reviewCount: number;
  skills: SkillItem[];
  portfolioProjects: PortfolioProject[];
  reviews: Array<{
    id: string;
    rating: number;
    comment: string;
    customerName: string;
    isCustomerConfirmed: boolean;
    createdAt: string;
  }>;
}

export interface CustomerProfile {
  id: string;
  userId: string;
  customerType: 'INDIVIDUAL' | 'CONTRACTOR' | 'BUSINESS';
  profilePhotoUrl: string | null;
  state: string;
  district: string;
  city: string;
  area: string;
  preferredLanguage: string;
  contactPreference: 'PLATFORM_ENQUIRY' | 'PHONE' | 'EMAIL';
}

export interface WorkerSearchItem {
  workerCode: string;
  fullName: string;
  isSample: boolean;
  profession: string;
  profilePhotoUrl: string | null;
  specializations: string[];
  experienceYears: number;
  badges?: WorkerMilestoneBadge[];
  bio: string;
  location: {
    city: string;
    area: string | null;
    district: string | null;
    state: string;
    serviceRadiusKm: number;
    visibilityLevel: string;
  };
  availabilityStatus: string;
  preferredEmploymentType: string;
  verificationStatus: string;
  kaamScore: number;
  distanceKm?: number | null;
  portfolioCount: number;
  completedJobsCount: number;
  averageRating: number | null;
  reviewCount: number;
  skills: SkillItem[];
  match?: {
    score: number;
    reasons: string[];
    factors?: Array<{
      factor: string;
      earned: number;
      max: number;
      status: string;
      explanation: string;
    }>;
  };
}

export interface CustomerDashboardData {
  fullName: string;
  customerCity: string;
  stats: {
    totalJobsPosted: number;
    activeJobs: number;
    draftJobs?: number;
    jobsInProgress?: number;
    completedJobs?: number;
    receivedApplications: number;
    shortlistedWorkers: number;
    selectedWorkers?: number;
  };
  recentlyViewedWorkers: Array<{
    workerCode: string;
    fullName: string;
    profession: string;
    city: string;
    viewedAt: string;
  }>;
  recommendedWorkers: WorkerSearchItem[];
  recentActivities: Array<{
    type: string;
    title: string;
    status: string;
    timestamp: string;
  }>;
}

export interface EnquiryItem {
  id: string;
  subject: string;
  message: string;
  workLocation: string;
  preferredDate: string;
  status: string;
  createdAt: string;
  worker: {
    workerCode: string;
    fullName: string;
    profession: string;
    city: string;
  };
}

export interface JobItem {
  id: string;
  title: string;
  description: string;
  tradeCategory: string;
  state: string;
  district: string;
  city: string;
  area: string;
  workType: 'ONE_TIME' | 'DAILY' | 'CONTRACT' | 'LONG_TERM';
  budgetMin: number | null;
  budgetMax: number | null;
  budgetType: 'FIXED' | 'DAILY' | 'HOURLY' | 'NEGOTIABLE';
  expectedStartDate: string;
  expectedDuration: string;
  workersRequired: number;
  minExperienceYears: number;
  urgency: 'IMMEDIATE' | 'NORMAL' | 'FLEXIBLE';
  applicationDeadline: string;
  contactPreference: string;
  status: string;
  workStatus: string;
  completionRequestedBy: string | null;
  cancellationReason: string | null;
  disputeReason: string | null;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
  customer?: {
    fullName: string;
    customerType: string;
    city: string;
  };
  requiredSkills: SkillItem[];
  applicationCount: number;
  assignmentCount: number;
  match?: {
    score: number;
    reasons: string[];
  } | null;
  assignments?: Array<{
    id: string;
    workerCode: string;
    workerName: string;
    agreedRate: number | null;
    status: string;
    assignedAt: string;
  }>;
  hasReview?: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  linkUrl: string;
  isRead: boolean;
  createdAt: string;
}


