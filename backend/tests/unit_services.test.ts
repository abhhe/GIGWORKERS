import { WorkerProfile } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { sanitizeUntrustedText } from '../src/services/ai.service';
import { evaluateWorkerMatch } from '../src/services/matching.service';
import {
  calculateProfileCompletion,
  computeWorkerBadges,
} from '../src/services/profileCompletion.service';
import { parseJsonArray } from '../src/utils/sanitize';
import { detectImageFormatByMagicBytes } from '../src/utils/uploadSecurity';
import { computeRatingSummary, formatPublicLocation } from '../src/utils/workerFormatting';

function makeWorkerProfile(overrides: Partial<WorkerProfile> = {}): WorkerProfile {
  return {
    id: 'wp-1',
    userId: 'u-1',
    workerCode: 'KS-W-TEST01',
    profession: 'Electrician',
    profilePhotoUrl: null,
    specializations: '[]',
    preferredCategories: '[]',
    previousExperience: '',
    certifications: '',
    experienceYears: 0,
    city: 'Hyderabad',
    district: '',
    area: '',
    state: '',
    latitude: null,
    longitude: null,
    serviceRadiusKm: 15,
    bio: '',
    dailyRateMin: null,
    dailyRateMax: null,
    availabilityStatus: 'AVAILABLE',
    preferredWorkingHours: '9 AM - 6 PM',
    preferredEmploymentType: 'DAILY_WAGE',
    preferredLanguage: 'en',
    showPhonePublicly: false,
    showEmailPublicly: false,
    publicLocationLevel: 'CITY_AREA',
    isProfilePublic: true,
    profileViews: 0,
    verificationStatus: 'UNVERIFIED',
    kaamScore: 10,
    kaamScoreBreakdown: '{}',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

describe('Unit — Matching Service (7-factor scoring & cold-start fairness)', () => {
  it('scores a strong match near 100 and explains matched factors', () => {
    const result = evaluateWorkerMatch(
      {
        profession: 'Electrician',
        skills: ['House Wiring', 'MCB & Distribution Panel'],
        specializations: ['Inverter Setup'],
        city: 'Hyderabad',
        area: 'Madhapur',
        state: 'Telangana',
        experienceYears: 6,
        availabilityStatus: 'AVAILABLE',
        verificationStatus: 'VERIFIED',
        averageRating: 4.8,
        reviewCount: 12,
        portfolioCount: 3,
        preferredEmploymentType: 'DAILY_WAGE',
        dailyRateMin: 700,
        dailyRateMax: 900,
      },
      {
        profession: 'Electrician',
        requiredSkills: ['House Wiring'],
        city: 'Hyderabad',
        area: 'Madhapur',
        minExperienceYears: 3,
        workType: 'DAILY',
        budgetMax: 1000,
      }
    );

    expect(result.score).toBeGreaterThanOrEqual(90);
    expect(result.factors).toHaveLength(7);
    expect(result.reasons.length).toBeGreaterThan(0);
    expect(result.breakdown.skill).toBe(40);
    expect(result.breakdown.location).toBe(25);
  });

  it('gives cold-start fairness baseline to verified/portfolio workers without reviews', () => {
    const withPortfolio = evaluateWorkerMatch(
      {
        profession: 'Plumber',
        skills: ['Pipe Fitting'],
        specializations: [],
        city: 'Pune',
        area: 'Kothrud',
        state: 'Maharashtra',
        experienceYears: 2,
        availabilityStatus: 'AVAILABLE',
        verificationStatus: 'VERIFIED',
        averageRating: null,
        reviewCount: 0,
        portfolioCount: 2,
      },
      { profession: 'Plumber', city: 'Pune' }
    );

    expect(withPortfolio.breakdown.reputation).toBe(6);
    expect(withPortfolio.score).toBeGreaterThan(70);
  });

  it('penalizes unavailable workers and mismatched professions', () => {
    const mismatch = evaluateWorkerMatch(
      {
        profession: 'Painter',
        skills: ['Interior Wall Painting'],
        specializations: [],
        city: 'Delhi',
        area: 'Rohini',
        state: 'Delhi',
        experienceYears: 1,
        availabilityStatus: 'UNAVAILABLE',
        verificationStatus: 'UNVERIFIED',
        averageRating: null,
        reviewCount: 0,
      },
      {
        profession: 'Electrician',
        requiredSkills: ['House Wiring'],
        city: 'Mumbai',
        minExperienceYears: 5,
      }
    );

    expect(mismatch.score).toBeLessThan(30);
    expect(mismatch.breakdown.availability).toBe(0);
    expect(mismatch.breakdown.skill).toBe(0);
  });
});

describe('Unit — Profile Completion & Milestone Badges', () => {
  it('computes 100% completion and awards all milestone badges when complete', () => {
    const profile = makeWorkerProfile({
      profilePhotoUrl: '/uploads/photo.jpg',
      experienceYears: 5,
      district: 'Hyderabad',
      area: 'Madhapur',
      state: 'Telangana',
      bio: 'Experienced residential and commercial electrician with 5+ years of work.',
      verificationStatus: 'VERIFIED',
    });

    const completion = calculateProfileCompletion({
      fullName: 'Ramesh Kumar',
      profile,
      skillsCount: 3,
      projectsCount: 2,
    });

    expect(completion.percentage).toBe(100);
    expect(completion.missingItems).toHaveLength(0);

    const badges = computeWorkerBadges({
      verificationStatus: 'VERIFIED',
      projectsCount: 2,
      completionPercentage: completion.percentage,
      averageRating: 4.9,
      reviewCount: 4,
      completedJobsCount: 3,
    });

    const ids = badges.map((b) => b.id);
    expect(ids).toContain('verified_identity');
    expect(ids).toContain('portfolio_builder');
    expect(ids).toContain('profile_complete');
    expect(ids).toContain('top_rated');
    expect(ids).toContain('proven_track_record');
  });

  it('lists missing items and next actions for incomplete profiles', () => {
    const profile = makeWorkerProfile({ city: '', profession: '' });
    const completion = calculateProfileCompletion({
      fullName: 'A',
      profile,
      skillsCount: 0,
      projectsCount: 0,
    });

    expect(completion.percentage).toBeLessThan(50);
    expect(completion.missingItems.length).toBeGreaterThan(5);
    expect(completion.nextActions.length).toBe(completion.missingItems.length);
  });
});

describe('Unit — Upload Security Magic Bytes & Formatting Utilities', () => {
  it('detects JPEG, PNG, and WEBP magic bytes and rejects invalid payloads', () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const webp = Buffer.concat([
      Buffer.from('RIFF', 'ascii'),
      Buffer.from([0, 0, 0, 0]),
      Buffer.from('WEBP', 'ascii'),
    ]);
    const fakeScript = Buffer.from('<script>alert(1)</script>');

    expect(detectImageFormatByMagicBytes(jpeg)).toBe('jpg');
    expect(detectImageFormatByMagicBytes(png)).toBe('png');
    expect(detectImageFormatByMagicBytes(webp)).toBe('webp');
    expect(detectImageFormatByMagicBytes(fakeScript)).toBeNull();
    expect(detectImageFormatByMagicBytes(Buffer.from([0xff, 0xd8]))).toBeNull();
  });

  it('computes rating summary and enforces CITY_ONLY privacy', () => {
    expect(computeRatingSummary([])).toEqual({ reviewCount: 0, averageRating: null });
    expect(computeRatingSummary([{ rating: 5 }, { rating: 4 }, { rating: 5 }])).toEqual({
      reviewCount: 3,
      averageRating: 4.7,
    });

    const hiddenArea = formatPublicLocation({
      city: 'Hyderabad',
      area: 'Madhapur',
      district: 'Rangareddy',
      state: 'Telangana',
      serviceRadiusKm: 15,
      publicLocationLevel: 'CITY_ONLY',
    });
    expect(hiddenArea.city).toBe('Hyderabad');
    expect(hiddenArea.area).toBeNull();
    expect(hiddenArea.district).toBeNull();

    const visibleArea = formatPublicLocation({
      city: 'Hyderabad',
      area: 'Madhapur',
      district: 'Rangareddy',
      state: 'Telangana',
      serviceRadiusKm: 15,
      publicLocationLevel: 'CITY_AREA',
    });
    expect(visibleArea.area).toBe('Madhapur');
    expect(visibleArea.district).toBe('Rangareddy');
  });

  it('safely parses JSON arrays and strips control characters from untrusted text', () => {
    expect(parseJsonArray('["Wiring","Solar",42]')).toEqual(['Wiring', 'Solar']);
    expect(parseJsonArray('not-json')).toEqual([]);
    expect(sanitizeUntrustedText('  hello\x00\nworld  ')).toBe('hello world');
  });
});
