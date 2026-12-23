// Cognitive Growth Lab: data container.
export function cog(data) {
  const c = data.cognitive || (data.cognitive = {});
  if (!c.journals) c.journals = {};
  if (!c.brain) c.brain = { done: {}, months: {} };
  if (!c.maths) c.maths = { c: {}, reviews: [] };
  return c;
}
export const MOD = { spiritual: { name: 'Spiritual Development', base: 'spiritual' }, lifestages: { name: 'Life Stages & Family Essentials', base: 'lifestages' }, talents: { name: 'Talents & Interests Discovery', base: 'talents' }, learning: { name: 'Knowledge & Learning OS', base: 'learning' }, cognitive: { name: 'Cognitive Growth Lab', base: 'cognitive' }, routine: { name: 'Routine & Discipline Hub', base: 'routine' }, health: { name: 'Health Vault', base: 'health' }, nutrition: { name: 'Nutrition & Growth Center', base: 'nutrition' }, social: { name: 'Social Life & Friendship', base: 'social' }, character: { name: 'Character & Values OS', base: 'character' }, finance: { name: 'Financial Literacy & Future Planning OS', base: 'finance' }, memory: { name: 'Memory & Legacy Vault', base: 'memory' }, review: { name: 'Parent-Child Review System', base: 'review' } };
