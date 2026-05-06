import { HashMap } from "../../../Utils/HashMap";
import { Creature } from "../Enities/Creature";
import { IStateRollback } from "../StateRecord/IStateRollback";
import { CreatureType } from "../enums/CreatureType";
import { BattleData } from "../Utils/BattleData";
import { OptType } from "../enums/OptType";
import { BattleGlobal } from "../Utils/BattleGlobal";
import { EventManager } from "../../Common/Event/EventManager";
import { EventType } from "../../Common/Event/EventType";
import { DataManager } from "../../../Managers/DataManager";
import { BattleItemDefine } from "../../../Data/BattleItemDefine";
import { LoadResUtil } from "db://assets/Scripts/Utils/LoadResUtil";
import { TipsManager } from "../../TipsManager";
import { UserService } from "../../../Services/UserService";
import { User } from "../../../Models/User";
import { BattleItemManagerRecord } from "../StateRecord/Managers/BattleItemManagerRecord";

export class BattleItemManager implements IStateRollback {
  /** Owner of this item list (the hero / creature that owns the items) */
  public readonly owner: Creature;

  /** All item IDs currently owned by the hero. */
  private ownItemIds: number[];

  // --------------------------------------------------------------------
  // Construction & basic helpers
  // --------------------------------------------------------------------

  constructor(owner: Creature) {
    this.owner = owner;
    this.ownItemIds = [];
  }

  /**
   * Returns a shallow copy of the current item list.
   */
  public getItems(): number[] {
    return [...this.ownItemIds];
  }

  /**
   * Returns true if the hero already owns `id`.
   */
  public hasItem(id: number): boolean {
    return this.ownItemIds.includes(id);
  }

  // --------------------------------------------------------------------
  // Core shop logic
  // --------------------------------------------------------------------

  /** Called when a player successfully buys an item from the shop. */
  public addItem(id: number): void {
    console.log('battle shop - item purchased:', id);
    let price = this.calcCostConsideringInventory(id);
    let existItems = this.getExistItemRecipes(DataManager.Instance.battleItems[id].RecipeIds);
    this.ownItemIds = this.removeByIndex(this.ownItemIds, existItems);

    this.owner.CoinMgr.reduceCoin(price);
    // if (this.hasItem(id)) {
    //   console.warn(`Hero already owns item ${id}.`);
    //   return;
    // }
    this.ownItemIds.push(id);

    this.owner.attributes.ResetItemAttr();
    this.ownItemIds.forEach(id => {
      this.owner.attributes.AddItemAttr(id);
    })
    // Store locally

    // Notify all UI listeners that the inventory changed
    // TipsManager.Instance.showSuccessTips('');
    if (this.owner.user.id == User.Instance.user.id) {
      EventManager.Instance.dispatch(EventType.OnBattleItemsRefreshUI, this.getItems());
    }
  }

  public sellItem(id : number) {
    let sellPrice = DataManager.Instance.battleItems[id].SellPrice;
    this.owner.CoinMgr.addCoin(sellPrice);
    this.removeItem(id);
  }

  /** Called by the UI when a player clicks “Buy”. */
  public requestBuyItem(id: number): void {
    // Send the buy‑request packet to the server
    BattleData.frameHandle.opt = OptType.BuyItem;
    BattleData.frameHandle.optValue1 = id;

    // (You might also want an optimistic UI update here)
  }

  /** Called by the UI when a player clicks “Buy”. */
  public requestSellItem(id: number): void {
    // Send the buy‑request packet to the server
    BattleData.frameHandle.opt = OptType.SellItem;
    BattleData.frameHandle.optValue1 = id;

    // (You might also want an optimistic UI update here)
  }

  removeByIndex<T>(arr: T[], removeIdx: number[]): T[] {
    const set = new Set(removeIdx);           // fast O(1) lookup
  
    return arr.filter((_, i) => !set.has(i));
  }

  /** Removes an item from the hero’s inventory. */
  public removeItem(id: number): void {
    const idx = this.ownItemIds.indexOf(id * 1);
    if (idx === -1) return;

    // if ((id - 1) > this.ownItemIds.length) {
    //   console.log('battle shop - there is nothing to sell');
    //   EventManager.Instance.dispatch(EventType.OnBattleItemsRefreshUI, this.getItems());

    //   return;
    // }
    this.owner.attributes.RemoveItemAttr(id);

    this.ownItemIds.splice(idx, 1);

    // Update UI
    if (this.owner.user.id == User.Instance.user.id) {
      EventManager.Instance.dispatch(EventType.OnBattleItemsRefreshUI, this.getItems());
    }
  }

  /** Upgrades an item to the next tier. */
  public upgradeItem(oldId: number, newId: number): void {
    if (!this.hasItem(oldId)) return;
    this.removeItem(oldId);
    this.addItem(newId);
  }

  // --------------------------------------------------------------------
  // API helpers (remote‑server integration)
  // --------------------------------------------------------------------

  /** Fetch the full definition for an item by ID. */
  public getItemInfo(id: number): BattleItemDefine | undefined {
    return DataManager.Instance.battleItems[id];
  }

  /**
   * Example helper that would call your backend to query a hero’s
   * current gold and validate that they can afford `id` before sending
   * the buy request.
   */
  public async tryBuyItem(id: number): Promise<boolean> {
    let coin = this.owner.user.coin;
    // const { gold } = await Api.getHeroGold(this.owner.id);

    const price = this.calcCostConsideringInventory(id);
    if (price == 0) {
      console.warn('item info incorrect, item price is 0');
      return false;
    }

    if (coin < price) {
      console.log('not enough money');
      TipsManager.Instance.showTips('AAA AAAAA.');

      return false;          // Not enough money
    }

    if (this.getItems().length >= 6) {
      let existItems = this.getExistItemRecipes(DataManager.Instance.battleItems[id].RecipeIds);
      if (existItems.length < 1) {
        TipsManager.Instance.showTips('A AA AAAA AAAA.');
        return false;
      }
    }

    // Optimistically update UI
    // this.addItem(id);

    // Send the request to the server
    this.requestBuyItem(id);
    return true;
  }

  public async trySellItem(id: number): Promise<boolean> {
    // let coin = this.owner.user.coin;
    // const { gold } = await Api.getHeroGold(this.owner.id);

    this.requestSellItem(id);
    return true;
  }

   // --------------------------------------------------------------------
  // Helper: does the hero own *all* required ingredients?
  // --------------------------------------------------------------------
  private canCombineWith(ids: number[]): boolean {
    const owned = this.ownItemIds;
    return ids.every(id => owned.includes(id));
  }

  // --------------------------------------------------------------------
  // Core API: try to combine a set of items into an output
  // --------------------------------------------------------------------
  /**
   * Attempts to craft `outputId` from the hero’s inventory.
   *
   * @param outputId The ID of the item that will be produced.
   * @returns true if crafting succeeded, false otherwise.
   */
  public tryCombine(outputId: number): boolean {
    const recipe = DataManager.Instance.battleItems[outputId]?.RecipeIds;
    if (!recipe) {
      console.warn(`Item ${outputId} has no recipe.`);
      return false;
    }

    // 1️⃣  Verify all ingredients are present
    if (!this.canCombineWith(recipe)) {
      console.warn(`Missing ingredients for item ${outputId}.`);
      return false;
    }

    // 2️⃣  Remove all ingredients from the inventory
    recipe.forEach(ing => this.removeItem(ing));

    // 3️⃣  Add the new composite item
    this.addItem(outputId);

    // 4️⃣  Notify UI / server (if you have a dedicated event)
    // EventManager.Instance.dispatch(EventType.OnBattleItemCombine, {
    //   output: outputId,
    //   ingredients: recipe.ingredientIds,
    // });

    return true;
  }

  /* ------------------------------------------------------------------
     Existing CRUD methods stay the same (addItem, removeItem, etc.)
   ------------------------------------------------------------------ */

  // --------------------------------------------------------------------
  // Optional: expose a “list of craftable items” helper
  // --------------------------------------------------------------------
  public getCraftableItems(): number[] {
    const craftable: number[] = [];
    for (const id in DataManager.Instance.battleItems) {
      const item = DataManager.Instance.battleItems[Number(id)];
      if (!item.RecipeIds) continue;                  // not a composite

      if (this.canCombineWith(item.RecipeIds)) {
        craftable.push(Number(id));
      }
    }
    return craftable;
  }

  /**
   * Calculates the total cost of the items that are NOT already in your inventory.
   *
   * @param recipeIds – array of item ids you want to craft (e.g. [3,4] for “item 5”)
   * @returns total price you’d have to pay
   */
  // calcItemPrice(itemId : number): number {
  //   let itemDefine = DataManager.Instance.battleItems[itemId];
  //   const required = this.countBaseRequirements(itemDefine?.RecipeIds ?? []);

  //   const inventoryCount = new Map<number, number>();
  //   for (const id of this.ownItemIds) {
  //     if (!required.has(id)) continue;          // not needed at all
  //     inventoryCount.set(id, (inventoryCount.get(id) ?? 0) + 1);
  //   }

  //   let total = itemDefine.RecipePrice;
  //   for (const [id, qtyNeeded] of required.entries()) {
  //     const have = inventoryCount.get(id) ?? 0;          // owned copies
  //     const toBuy = Math.max(0, qtyNeeded - have);      // still missing

  //     if (toBuy > 0) {
  //       const pricePerUnit = DataManager.Instance.battleItems[id].RecipePrice;
  //       if (pricePerUnit === undefined) {
  //         throw new Error(`Price for item ${id} is unknown`);
  //       }
  //       total += pricePerUnit * toBuy;
  //     }
  //   }

  //   return total;
  // }

  calcItemPrice(itemId : number): number {
    let itemDefine = DataManager.Instance.battleItems[itemId];
    const recipeIds = itemDefine?.RecipeIds ?? [];
    /* ---------- inventory as a count map --------------------------------- */
    const invCount = new Map<number, number>();
    for (const id of this.ownItemIds) {
      invCount.set(id, (invCount.get(id) ?? 0) + 1);
    }
  
    let totalCost = itemDefine.RecipePrice;
  
    /* ---------- recursive “build” routine ------------------------------ */
    function build(subItemId: number): void {
      // 1️⃣  Is the whole item already in inventory?
      const have = invCount.get(subItemId) ?? 0;
      if (have > 0) {                // consume one copy → no cost
        invCount.set(subItemId, have - 1);
        return;
      }
  
      /* ------------------------------------------------------------------ */
      /* 2️⃣  Need to construct it from scratch                           */
      const components = DataManager.Instance.battleItems[subItemId].RecipeIds;
      if (!components) {              // base item – buy it
        const pricePerUnit = DataManager.Instance.battleItems[subItemId].RecipePrice;
        if (pricePerUnit === undefined)
          throw new Error(`Missing price for base item ${subItemId}`);
        totalCost += pricePerUnit;
        return;
      }
  
      /* 3️⃣  Composite item – build each component in turn */
      for (const comp of components) {
        build(comp);
      }
    }
  
    /* ---------- kick off the recursion for all top‑level recipes --------- */
    for (const id of recipeIds) {
      build(id);
    }
  
    return totalCost;
  }
  /**
   * Returns a map `<baseItemId → qtyNeeded>` for the supplied recipe IDs.
   *
   * @param recipeIds  top‑level item ids you want to analyse.  
   *                   If omitted or `undefined` an empty map is returned.
   */
  countBaseRequirements(recipeIds?: number[]): Map<number, number> {
    const result = new Map<number, number>();

    function add(id: number) {
      // guard against a missing battleItem – useful during debugging
      const battleItem = DataManager.Instance.battleItems[id];
      if (!battleItem) {
        throw new Error(`countBaseRequirements: unknown item id ${id}`);
      }

      const compRecipe = battleItem.RecipeIds;   // array of component ids or undefined

      if (!compRecipe) {                        // base item
        result.set(id, (result.get(id) ?? 0) + 1);
      } else {                                  // composite – recurse into each component
        for (const comp of compRecipe) add(comp);
      }
    }

    // `recipeIds` may be undefined → use an empty array instead
    (recipeIds ?? []).forEach(add);

    return result;
  }

  /**
   * Memoised recursive calculation of the full price that would be paid to
   * build one copy of `id` from scratch.
   */
  private readonly fullPriceMemo = new Map<number, number>();

  getFullPrice(id: number): number {
    if (this.fullPriceMemo.has(id)) return this.fullPriceMemo.get(id)!;

    const battleItem = DataManager.Instance.battleItems[id];
    const compRecipe = battleItem.RecipeIds;

    // Base item – only its purchase price counts
    if (!compRecipe) {
      this.fullPriceMemo.set(id, battleItem.RecipePrice ?? 0);
      return battleItem.RecipePrice ?? 0;
    }

    // Composite: sum component costs recursively
    let cost = 0;
    for (const comp of compRecipe) cost += this.getFullPrice(comp);

    // Add this item's own recipe price
    cost += battleItem.RecipePrice ?? 0;

    this.fullPriceMemo.set(id, cost);
    return cost;
  }

  /**
   * Helper that counts every item (base + composite) required to build the
   * supplied top‑level IDs.
   *
   * @param recipeIds  top‑level items you want to build
   */
  private countAllRequirements(recipeIds?: number[]): Map<number, number> {
    const result = new Map<number, number>();

    function add(id: number): void {
      // Increment counter for this item (even if it is a composite)
      result.set(id, (result.get(id) ?? 0) + 1);

      const compRecipe = DataManager.Instance.battleItems[id].RecipeIds;
      if (!compRecipe) return;               // base – nothing further

      for (const comp of compRecipe) add(comp);
    }

    (recipeIds ?? []).forEach(add);
    return result;
  }

  /**
   * Total money that must be spent to obtain `id`, given the inventory.
   *
   * @param id  top‑level item you want to have (may be composite)
   */
  calcCostConsideringInventory(id: number): number {
    /* ---------- inventory as a count map --------------------------------- */
    const inv = new Map<number, number>();
    for (const it of this.ownItemIds) {
      if (id == it) continue;
      inv.set(it, (inv.get(it) ?? 0) + 1);
    }

    /* ---------- full price if we build from scratch --------------------- */
    const fullPrice = this.getFullPrice(id);

    /* ---------- how many items (base + composite) are required --------- */
    const requiredMap = this.countAllRequirements([id]);   // Map<itemId, qtyNeeded>

    /* ---------- discount for owned copies of *any* required item -------- */
    let discount = 0;
    for (const [reqId, qtyNeeded] of requiredMap.entries()) {
      const ownedQty = inv.get(reqId) ?? 0;
      const usableQty = Math.min(qtyNeeded, ownedQty);
      if (usableQty > 0) {
        // The *full* cost of that item is removed from the total
        discount += usableQty * this.getFullPrice(reqId);
      }
    }

    /* ---------- final result -------------------------------------------- */
    let finalPrice = (fullPrice - discount) <= 0 ? DataManager.Instance.battleItems[id].RecipePrice : (fullPrice - discount);
    return finalPrice;
  }


  // countBaseRequirements(
  //   recipeIds?: number[]
  // ): Map<number, number> {
  //   const ids = recipeIds ?? [];           // fallback to empty array

  //   const result = new Map<number, number>();

  //   function add(id: number) {
  //     const components = DataManager.Instance.battleItems[id].RecipeIds;
  //     if (components) {
  //       for (const comp of components) add(comp);
  //     } else {
  //       result.set(id, (result.get(id) ?? 0) + 1);
  //     }
  //   }

  //   ids.forEach(add);                      // now always safe
  //   return result;
  // }

  /**
   * Indices in `ownItemIds` that satisfy the required amount of any
   * item (base or composite) needed for `targetRecipeIds`.
   */
  getExistItemRecipes(targetRecipeIds?: number[]): number[] {
    const required = this.countAllRequirements(targetRecipeIds);
    const remaining = new Map(required);
    const resultIndices: number[] = [];

    for (let i = 0; i < this.ownItemIds.length && remaining.size > 0; i++) {
      const id = this.ownItemIds[i];
      if (!remaining.has(id)) continue;

      resultIndices.push(i);

      const newCount = remaining.get(id)! - 1;
      if (newCount <= 0) remaining.delete(id);
      else remaining.set(id, newCount);
    }

    return resultIndices;
  }



  // --------------------------------------------------------------------
  // State‑rollback helpers (used by the game engine)
  // --------------------------------------------------------------------

  /**
   * Capture a snapshot of the current item list so that we can revert
   * later if the round ends in a draw or a rollback is requested.
   */
  public snapshot(): any {
    return this.getItems();
  }

  /**
   * Restore a previously captured state.
   * @param data Snapshot created by `snapshot()`.
   */
  public restore(data: any): void {
    // Overwrite the current list
    this.ownItemIds = Array.isArray(data) ? [...data] : [];

    // Notify UI that something changed
    EventManager.Instance.dispatch(EventType.OnBattleItemsRefreshUI, this.getItems());
  }

  public RefreshUI(): void {
    // Notify UI that something changed
    EventManager.Instance.dispatch(EventType.OnBattleItemsRefreshUI, this.getItems());
  }

  rollback(data: BattleItemManagerRecord): void {
    this.ownItemIds = data.ownItems;
  }
}
