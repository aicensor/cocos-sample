
export class BattleItemDefine {
    /* ---------- Identification & Assets --------------------------------- */
    public ID: number;                         // Unique numeric identifier
    public Name: string;                       // Human‑readable name
    public ShortDesc: string;                // Human‑readable description
    public FullDesc: string;                // Human‑readable description
    public Icon: string;                       // Path to the icon sprite
    // public Rarity: number = 1;                 // 1 = Common, 2 = Rare … (optional)
    public Type: number;                       // 1 Attack | 2 Defense | 3 Support | 4 Composite
    public Category: string;                   //  
  
    /* ---------- Economic / Unlock -------------------------------------- */
    public RecipePrice: number = 0;                  // Gold cost in the shop
    public Price: number = 0;                  // Gold cost in the shop
    public SellPrice: number = 0;                  // Gold cost in the shop
    // public UnlockLevel: number = 0;            // Minimum hero level required (if any)
  
    /* ---------- Upgrade Path ------------------------------------------ */
    public UpgradeTo?: number;                 // ID of next tier (undefined for final item)
    public RecipeIds: Array<number> = null;      // Ingredient IDs that create this item (empty for non‑composite)
  
    /* ---------- Core Stats --------------------------------------------- */
    public HP: number = 0;                     // Attack Damage
    public HPP: number = 0;                     // Attack Damage
    public AD: number = 0;                     // Attack Damage
    public AP: number = 0;                     // Ability Power
    public AS: number = 0;                     // Ability Power
    public AR: number = 0;                     // Ability Power
    public MR: number = 0;                     // Ability Power
    public MS: number = 0;                   // Movement speed bonus

    /* ---------- Spell Stats --------------------------------------------- */
    public UseCD: number = 0;                  // Spell cooldown
    public Buff: Array<number>;                // Buff effect id
  }
  