#pragma once
// Shared numbers from cask_kernel.c (synced verbatim into Private/).
extern "C" {
    double cask_recall_wine_cost(double altitude_km);
    double cask_mecha_repair_rate(void);
    double cask_orbit_altitude_min(void);
    double cask_mecha_strength(int talent_rank);
    double cask_victory_wine_mid(void);
    double cask_garrison_growth(double elapsed_sec, double rate);
    double cask_position_bonus(int nearby_allies, int flank_dirs, double lat_rad);
    double cask_rps_multiplier(int attacker_type, int defender_type);
    double cask_miscalc_chance(int talent_rank);
    double cask_marmaduke_effectiveness(void);
}
