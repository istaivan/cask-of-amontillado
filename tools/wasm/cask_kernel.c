/* cask_kernel.c — Cask of Amontillado shared numbers (C99 + libm).
 * ONE home for Phase-2 recall, mecha repair/strength, retreat altitudes,
 * garrison growth, tactical positioning bonuses, RPS combat multipliers,
 * general miscalculation, and Marmaduke's cosmic expeditionary effectiveness
 * so the web build and the UE5 module can never disagree.
 * Synced verbatim into ue5/Source/CaskOfAmontillado/Private/.
 */
#include <math.h>

/* Wine cost to recall a general from orbit at altitude_km.
 * Floor 5; +1 wine per 25 km of altitude. */
double cask_recall_wine_cost(double altitude_km) {
    if (altitude_km < 0.0) altitude_km = 0.0;
    double cost = 5.0 + floor(altitude_km / 25.0);
    return cost < 5.0 ? 5.0 : cost;
}

/* Passive mecha HP restored per second while on the surface. */
double cask_mecha_repair_rate(void) {
    return 4.0;
}

/* Base orbit altitude band after army annihilation: 150 + u*100, u in [0,1].
 * Returns the low end; UE/web add their own RNG on top. */
double cask_orbit_altitude_min(void) {
    return 150.0;
}

/* Mecha strength multiplier from talent rank (1..10) — generals are 4X class,
 * Fortunato (11) is 8X class (4.0 * 2.0). */
double cask_mecha_strength(int talent_rank) {
    if (talent_rank < 1) talent_rank = 1;
    if (talent_rank > 11) talent_rank = 11;
    double eff = (talent_rank >= 11) ? 2.0 : (1.0 + 0.05 * (double)(talent_rank - 1));
    return 4.0 * eff;
}

/* Victory wine payout range midpoint (web rolls 10..29). */
double cask_victory_wine_mid(void) {
    return 20.0;
}

/* Asymptotic local garrison growth (in K troops, cap 100K) on a held continent.
 * g(t) = 100 * (1 - exp(-rate * elapsed_sec)), clamped to [0, 100]. */
double cask_garrison_growth(double elapsed_sec, double rate) {
    if (elapsed_sec <= 0.0 || rate <= 0.0) return 0.0;
    double val = 100.0 * (1.0 - exp(-rate * elapsed_sec));
    if (val < 0.0) return 0.0;
    if (val > 100.0) return 100.0;
    return val;
}

/* Position-based tactical combat multiplier:
 * - Coordination: +15% per nearby friendly general/army (up to 3 -> +45%)
 * - Flanking:     +25% when attacking from 2+ directions
 * - High ground:  up to +10% based on polar/high-latitude elevation |lat_rad| */
double cask_position_bonus(int nearby_allies, int flank_dirs, double lat_rad) {
    if (nearby_allies < 0) nearby_allies = 0;
    if (nearby_allies > 3) nearby_allies = 3;
    double coord = 0.15 * (double)nearby_allies;
    double flank = (flank_dirs >= 2) ? 0.25 : 0.0;
    double alat = fabs(lat_rad);
    double elev_frac = alat / 1.2;
    if (elev_frac > 1.0) elev_frac = 1.0;
    return 1.0 + coord + flank + 0.10 * elev_frac;
}

/* Rock-Paper-Scissors combat multiplier between unit archetypes:
 *   0 = Battle Creature, 1 = Mecha, 2 = Tank
 *   Creature > Mecha (1.5x), Mecha > Tank (1.5x), Tank > Creature (1.5x);
 *   disadvantaged matchup = 0.7x; same class = 1.0x. */
double cask_rps_multiplier(int attacker_type, int defender_type) {
    if (attacker_type < 0 || attacker_type > 2 || defender_type < 0 || defender_type > 2) {
        return 1.0;
    }
    if (attacker_type == defender_type) return 1.0;
    if ((attacker_type == 0 && defender_type == 1) ||
        (attacker_type == 1 && defender_type == 2) ||
        (attacker_type == 2 && defender_type == 0)) {
        return 1.5;
    }
    return 0.7;
}

/* Low-rank general tactical miscalculation probability (0.0..0.15). */
double cask_miscalc_chance(int talent_rank) {
    if (talent_rank <= 2) return 0.15;
    if (talent_rank == 3) return 0.08;
    return 0.0;
}

/* Field Marshal Marmaduke Hammerhead's cosmic blue-unit effectiveness vs Fortunato. */
double cask_marmaduke_effectiveness(void) {
    return 0.75;
}
