export const SUBSCRIPTION_PLANS = {
  FREE: 'free',
  PREMIUM: 'premium',
};

export const FREE_PLAN_LIMITS = {
  pets: 1,
};

export function getUserPlan(userProfile) {
  return userProfile?.plan === SUBSCRIPTION_PLANS.PREMIUM ? SUBSCRIPTION_PLANS.PREMIUM : SUBSCRIPTION_PLANS.FREE;
}

export function isPremiumUser(userProfile) {
  return getUserPlan(userProfile) === SUBSCRIPTION_PLANS.PREMIUM;
}

export function getPetLimit(userProfile) {
  return isPremiumUser(userProfile) ? Infinity : FREE_PLAN_LIMITS.pets;
}

export function canCreatePet(userProfile, currentPetCount) {
  const limit = getPetLimit(userProfile);
  if (!Number.isFinite(limit)) {
    return true;
  }
  return Number(currentPetCount || 0) < limit;
}
