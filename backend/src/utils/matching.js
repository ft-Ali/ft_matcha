const PREFERENCE_TO_GENDERS = {
  men: ['male'],
  women: ['female'],
  both: ['male', 'female'],
  all: ['male', 'female', 'non-binary', 'other'],
};

export function isGenderCompatible(viewer, candidate) {
  if (!viewer?.gender || !candidate?.gender) {
    return true;
  }

  const viewerWants = PREFERENCE_TO_GENDERS[viewer.sexual_preference || 'both'] || PREFERENCE_TO_GENDERS.both;
  const candidateWants = PREFERENCE_TO_GENDERS[candidate.sexual_preference || 'both'] || PREFERENCE_TO_GENDERS.both;

  return viewerWants.includes(candidate.gender) && candidateWants.includes(viewer.gender);
}
