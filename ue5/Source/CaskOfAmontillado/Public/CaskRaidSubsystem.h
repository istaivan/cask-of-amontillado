#pragma once

#include "CoreMinimal.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "CaskRaidSubsystem.generated.h"

/**
 * Cask of Amontillado — Phase 2 orbital recall, mecha, garrison, and tactical
 * strategy math, kernel-sourced from cask_kernel.c.
 * Stands alone: no authored asset required. Blueprint-callable.
 */
UCLASS()
class CASKOFAMONTILLADO_API UCaskRaidSubsystem : public UGameInstanceSubsystem
{
	GENERATED_BODY()

public:
	/** Wine cost to recall a general from orbit at altitude (km). */
	UFUNCTION(BlueprintCallable, Category = "CaskOfAmontillado")
	float RecallWineCost(float AltitudeKm) const;

	/** Passive mecha HP restored per second on the surface. */
	UFUNCTION(BlueprintCallable, Category = "CaskOfAmontillado")
	float MechaRepairRate() const;

	/** Minimum orbit altitude (km) after army annihilation. */
	UFUNCTION(BlueprintCallable, Category = "CaskOfAmontillado")
	float OrbitAltitudeMin() const;

	/** Mecha strength multiplier from talent rank (1..11 Fortunato). */
	UFUNCTION(BlueprintCallable, Category = "CaskOfAmontillado")
	float MechaStrength(int32 TalentRank) const;

	/** Midpoint of victory wine payout. */
	UFUNCTION(BlueprintCallable, Category = "CaskOfAmontillado")
	float VictoryWineMid() const;

	/** Asymptotic local population garrison growth (0..100K) over elapsed seconds. */
	UFUNCTION(BlueprintCallable, Category = "CaskOfAmontillado")
	float GarrisonGrowth(float ElapsedSeconds, float Rate) const;

	/** Tactical combat multiplier from nearby allies, flanking directions, and latitude. */
	UFUNCTION(BlueprintCallable, Category = "CaskOfAmontillado")
	float PositionBonus(int32 NearbyAllies, int32 FlankDirections, float LatitudeRad) const;

	/** Rock-Paper-Scissors multiplier (0=Creature, 1=Mecha, 2=Tank). */
	UFUNCTION(BlueprintCallable, Category = "CaskOfAmontillado")
	float RpsMultiplier(int32 AttackerType, int32 DefenderType) const;

	/** Low-rank general tactical miscalculation probability. */
	UFUNCTION(BlueprintCallable, Category = "CaskOfAmontillado")
	float MiscalcChance(int32 TalentRank) const;

	/** Marmaduke Hammerhead's cosmic blue-unit effectiveness multiplier. */
	UFUNCTION(BlueprintCallable, Category = "CaskOfAmontillado")
	float MarmadukeEffectiveness() const;
};
