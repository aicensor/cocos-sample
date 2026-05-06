import { HashMap } from "../../../Utils/HashMap";
import { Creature } from "../Enities/Creature";
import { IStateRollback } from "../StateRecord/IStateRollback";
import { CreatureType } from "../enums/CreatureType";
import { BattleData } from "../Utils/BattleData";
import { OptType } from "../enums/OptType";
import { BattleGlobal } from "../Utils/BattleGlobal";
import { EventManager } from "../../Common/Event/EventManager";
import { EventType } from "../../Common/Event/EventType";
import { NetConfig } from "../../../Network/NetConfig";


/**
 * 效果管理器
 */
export class CoinManager implements IStateRollback{
  public Owner: Creature;
  public lvExpMap = new HashMap();

  public constructor(creature:Creature)
  {
      this.Owner = creature;
    //   for (let i = 0; i < 15; i++) {
    //     this.lvExpMap.put(i, i * 5);
    // }

    this.Owner.user.coin = BattleGlobal.defaultCoin;
  }



  public LogicUpdate(frameId) {
    if(frameId % Math.floor(1000 / NetConfig.frameTime) == 0){
      this.Owner.user.coin += BattleGlobal.coinPlusPerSecond;
    }
  }

  public addCoin(coin : number) {
    if (coin <= 0) {
      console.log('added coin amount can not be lower than 0');
      return;
    }
    this.Owner.user.coin += coin;
  }

  public reduceCoin(coin : number) {
    if (coin <= 0) {
      console.log('reduced coin amount can not be lower than 0');
      return;
    }

    this.Owner.user.coin -= coin;
  }

  public getCoin() {
    return this.Owner.user.coin;
  }


  rollback(data: any): void {
      
  }
}