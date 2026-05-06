import { HashMap } from "../../../Utils/HashMap";
import { Creature } from "../Enities/Creature";
import { IStateRollback } from "../StateRecord/IStateRollback";
import { CreatureType } from "../enums/CreatureType";
import { BattleData } from "../Utils/BattleData";
import { OptType } from "../enums/OptType";
import { BattleGlobal } from "../Utils/BattleGlobal";
import { EventManager } from "../../Common/Event/EventManager";
import { EventType } from "../../Common/Event/EventType";
import { LevelManagerRecord } from "../StateRecord/Managers/LevelManagerRecord";
import { DataManager } from "../../../Managers/DataManager";




/**
 * 效果管理器
 */
export class LevelManager implements IStateRollback{
  public Owner: Creature;
  public lvExpMap = new HashMap();
  public level = 1;
  public exp = 0;

  public constructor(creature:Creature)
  {
    this.Owner = creature;
    let baseExp = DataManager.Instance.balanceDefine.BaseLvUpExp;
    let expIncre = DataManager.Instance.balanceDefine.ExpIncre;
    for (let i = 1; i < 15; i++) {
      this.lvExpMap.put(i, baseExp + (i - 1) * expIncre);
    }
  }

  public addExp(exp : number) {
    console.log('leveling  AA : ', exp + 'AA');
    if (this.level >= 15) {
      return;
    }

    this.exp += exp;
    this.checkLvUp();
  }

  public checkLvUp() {
    console.log('leveling  ', this.Owner.user.nickname,'  current exp : ', this.exp, 'lvup exp : ', this.lvExpMap.get(this.level));
    let lvUpValue = 0;
    let lv = this.level;
    while(this.exp >= this.lvExpMap.get(lv + lvUpValue)) {
      this.exp -= this.lvExpMap.get(lv + lvUpValue);
      lvUpValue++;
      // this.lvUpHandle();
    }
    
    if (lvUpValue != 0)  {
      if (BattleGlobal.isStandaloneFlag) {
        this.lvUpHandle(lvUpValue);
      } else {
        BattleData.frameHandle.opt = OptType.LvUp;
        BattleData.frameHandle.optValue1 = lvUpValue; 
      }
    }
  }

  public lvUpHandle(lvUpValue : number) {
    if (this.level >= 15) {
      return;
    }
    this.level += lvUpValue;
    console.log('leveling ', this.Owner.user.nickname,' AA AA, AA AA : ', this.level);
    
    this.Owner.attributes.InitLvUpAttr(this.Owner.characterDefine, this.level, CreatureType.Character);
    this.Owner.SkillMgr.RefreshUI();

    this.showLvUpEffect();
  }

  showLvUpEffect() {

  }

  public get() { 
    return this.level;
  }

  rollback(data: LevelManagerRecord): void {
    this.level = data.level;
    this.exp = data.exp;
  }
}