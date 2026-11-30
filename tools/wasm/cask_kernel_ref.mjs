// cask_kernel_ref.mjs — line-for-line JS twin of cask_kernel.c (parity reference).
export function cask_recall_wine_cost(altitude_km) {
  if (altitude_km < 0.0) altitude_km = 0.0;
  const cost = 5.0 + Math.floor(altitude_km / 25.0);
  return cost < 5.0 ? 5.0 : cost;
}
export function cask_mecha_repair_rate() { return 4.0; }
export function cask_orbit_altitude_min() { return 150.0; }
export function cask_mecha_strength(talent_rank) {
  if (talent_rank < 1) talent_rank = 1;
  if (talent_rank > 11) talent_rank = 11;
  const eff = (talent_rank >= 11) ? 2.0 : (1.0 + 0.05 * (talent_rank - 1));
  return 4.0 * eff;
}
export function cask_victory_wine_mid() { return 20.0; }
export function cask_garrison_growth(elapsed_sec, rate) {
  if (elapsed_sec <= 0.0 || rate <= 0.0) return 0.0;
  const val = 100.0 * (1.0 - Math.exp(-rate * elapsed_sec));
  if (val < 0.0) return 0.0;
  if (val > 100.0) return 100.0;
  return val;
}
export function cask_position_bonus(nearby_allies, flank_dirs, lat_rad) {
  if (nearby_allies < 0) nearby_allies = 0;
  if (nearby_allies > 3) nearby_allies = 3;
  const coord = 0.15 * nearby_allies;
  const flank = (flank_dirs >= 2) ? 0.25 : 0.0;
  const alat = Math.abs(lat_rad);
  const elev_frac = Math.min(1.0, alat / 1.2);
  return 1.0 + coord + flank + 0.10 * elev_frac;
}
export function cask_rps_multiplier(attacker_type, defender_type) {
  if (attacker_type < 0 || attacker_type > 2 || defender_type < 0 || defender_type > 2) {
    return 1.0;
  }
  if (attacker_type === defender_type) return 1.0;
  if ((attacker_type === 0 && defender_type === 1) ||
      (attacker_type === 1 && defender_type === 2) ||
      (attacker_type === 2 && defender_type === 0)) {
    return 1.5;
  }
  return 0.7;
}
export function cask_miscalc_chance(talent_rank) {
  if (talent_rank <= 2) return 0.15;
  if (talent_rank === 3) return 0.08;
  return 0.0;
}
export function cask_marmaduke_effectiveness() { return 0.75; }
