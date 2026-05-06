import { HashMap } from "../../../../../../Scripts/Utils/HashMap";
import { Creature } from "../../Enities/Creature";
import { CreatureManager } from "../../Managers/CreatureManager";
import { CreatureRecord } from "../Enities/CreatureRecord";
import { IStateRecord } from "../IStateRecord";

export class CreatureManagerRecord implements IStateRecord{

    public creatureMap=new HashMap();
    public idx:number=0;


    /**
     * 记录状态
     */
    record(data:CreatureManager):void{
      let creatureList = data.creatureMap.values();
      for (let creature of creatureList) {
        let c = (creature as Creature);
        let creatureRecord = new CreatureRecord();
        creatureRecord.record(c);  //记录状态
        this.creatureMap.put(c.entityId, creatureRecord);
      }
      this.idx = data.idx;
    }

    // added by kky1106 for ram test
    clear() {
      let creatureList = this.creatureMap.values();
      for (let creatureRecord of creatureList) {
        let record = creatureRecord as CreatureRecord;
        record.Clear();
      }
      this.creatureMap.clear(); 
    }
    // ---end

}