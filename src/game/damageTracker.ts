export interface DamageHitRecord {
  id: number;
  amount: number;
  time: number;
  isCrit: boolean;
  source?: string;
}

export interface DamageStatsSnapshot {
  totalDamage: number;
  dps: number;
  maxHit: number;
  comboCount: number;
  comboTimer: number;
  recentHits: DamageHitRecord[];
}

export class DamageTracker {
  private totalDamage = 0;
  private maxHit = 0;
  private comboCount = 0;
  private comboTimer = 0;
  private recentHits: DamageHitRecord[] = [];
  private dpsHistory: Array<{ amount: number; time: number }> = [];
  private nextHitId = 1;

  public recordHit(amount: number, source = 'Knife'): void {
    if (amount <= 0) return;
    const now = performance.now() / 1000;

    this.totalDamage += amount;
    this.maxHit = Math.max(this.maxHit, amount);

    // Combo system: resets if 3.2s pass without a hit
    if (this.comboTimer > 0) {
      this.comboCount += 1;
    } else {
      this.comboCount = 1;
    }
    this.comboTimer = 3.2;

    const isCrit = amount >= 450 || amount === this.maxHit;

    const hitRecord: DamageHitRecord = {
      id: this.nextHitId++,
      amount,
      time: now,
      isCrit,
      source,
    };

    this.recentHits.push(hitRecord);
    if (this.recentHits.length > 8) {
      this.recentHits.shift();
    }

    this.dpsHistory.push({ amount, time: now });
  }

  public update(dt: number): void {
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer <= 0) {
        this.comboCount = 0;
      }
    }

    // Clean up DPS entries older than 3.0s
    const now = performance.now() / 1000;
    while (this.dpsHistory.length > 0 && now - this.dpsHistory[0].time > 3.0) {
      this.dpsHistory.shift();
    }
  }

  public getDps(): number {
    if (this.dpsHistory.length === 0) return 0;
    const now = performance.now() / 1000;
    let sum = 0;
    for (const h of this.dpsHistory) {
      if (now - h.time <= 3.0) {
        sum += h.amount;
      }
    }
    return Math.round(sum / 3.0);
  }

  public getSnapshot(): DamageStatsSnapshot {
    return {
      totalDamage: this.totalDamage,
      dps: this.getDps(),
      maxHit: this.maxHit,
      comboCount: this.comboCount,
      comboTimer: this.comboTimer,
      recentHits: [...this.recentHits],
    };
  }

  public resetSession(): void {
    this.totalDamage = 0;
    this.maxHit = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.recentHits = [];
    this.dpsHistory = [];
  }
}
