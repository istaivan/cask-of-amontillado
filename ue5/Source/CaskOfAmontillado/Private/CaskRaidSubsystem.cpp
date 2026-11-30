#include "CaskRaidSubsystem.h"
#include "CaskKernel.h"

float UCaskRaidSubsystem::RecallWineCost(float AltitudeKm) const
{
	return static_cast<float>(cask_recall_wine_cost(static_cast<double>(AltitudeKm)));
}

float UCaskRaidSubsystem::MechaRepairRate() const
{
	return static_cast<float>(cask_mecha_repair_rate());
}

float UCaskRaidSubsystem::OrbitAltitudeMin() const
{
	return static_cast<float>(cask_orbit_altitude_min());
}

float UCaskRaidSubsystem::MechaStrength(int32 TalentRank) const
{
	return static_cast<float>(cask_mecha_strength(static_cast<int>(TalentRank)));
}

float UCaskRaidSubsystem::VictoryWineMid() const
{
	return static_cast<float>(cask_victory_wine_mid());
}

float UCaskRaidSubsystem::GarrisonGrowth(float ElapsedSeconds, float Rate) const
{
	return static_cast<float>(cask_garrison_growth(static_cast<double>(ElapsedSeconds), static_cast<double>(Rate)));
}

float UCaskRaidSubsystem::PositionBonus(int32 NearbyAllies, int32 FlankDirections, float LatitudeRad) const
{
	return static_cast<float>(cask_position_bonus(static_cast<int>(NearbyAllies), static_cast<int>(FlankDirections), static_cast<double>(LatitudeRad)));
}

float UCaskRaidSubsystem::RpsMultiplier(int32 AttackerType, int32 DefenderType) const
{
	return static_cast<float>(cask_rps_multiplier(static_cast<int>(AttackerType), static_cast<int>(DefenderType)));
}

float UCaskRaidSubsystem::MiscalcChance(int32 TalentRank) const
{
	return static_cast<float>(cask_miscalc_chance(static_cast<int>(TalentRank)));
}

float UCaskRaidSubsystem::MarmadukeEffectiveness() const
{
	return static_cast<float>(cask_marmaduke_effectiveness());
}
