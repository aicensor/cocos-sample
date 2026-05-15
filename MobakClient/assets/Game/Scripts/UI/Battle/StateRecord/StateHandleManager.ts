import { User } from "../../../Models/User";
import { LocalStorageUtil } from "../../../Utils/LocalStorageUtil";
import { Util } from "../../../Utils/Util";
import { Creature } from "../Enities/Creature";
import { CreatureManager } from "../Managers/CreatureManager";
import { SpawnMonManager } from "../SpawnMon/SpawnMonManager";
import { BattleData } from "../Utils/BattleData";
import { BattleGlobal } from "../Utils/BattleGlobal";
import { RandomUtil } from "../Utils/RandomUtil";
import { CreatureRecord } from "./Enities/CreatureRecord";
import { CreatureManagerRecord } from "./Managers/CreatureManagerRecord";
import { SpawnMonManagerRecord } from "./SpawnMon/SpawnMonManagerRecord";
import { SpawnRecord } from "./SpawnMon/SpawnRecord";
import { StateData } from "./StateData";

/**
 * 状态操作管理器
 */
export class StateHandleManager{

    public static Instance: StateHandleManager = new StateHandleManager();

     /**
     * 记录所有状态
     */
    public recordAllState(frameId:number):void{
      let stateData = new StateData();
      //设置帧数
      stateData.frameId = frameId;  
      //设置随机数种子
      stateData.randomSeed = RandomUtil.seed;

      //设置全局的一些数据
      stateData.blueGameIsVictory = BattleGlobal.blueGameIsVictory;
      stateData.isGameEndFlag = BattleGlobal.isGameEndFlag;
      stateData.blueScore = BattleGlobal.BlueScore;
      stateData.redScore = BattleGlobal.RedScore;

      //记录刷怪管理器状态
      stateData.spawnMonManagerRecord = new SpawnMonManagerRecord();
      stateData.spawnMonManagerRecord.record(SpawnMonManager.Instance);

      //记录所有生物对象状态
      stateData.creatureManagerRecord = new CreatureManagerRecord();
      stateData.creatureManagerRecord.record(CreatureManager.Instance);
     
      //序列化状态数据
      let stateDateStr = JSON.stringify(stateData);
      //缓存状态数据
      LocalStorageUtil.SetItem(LocalStorageUtil.stateRecordKey + User.Instance.user.id, stateDateStr);

      //console.log('===AAAA=========================')

      // added by kky1106 for ram test
      stateData.creatureManagerRecord.clear();
      stateData.spawnMonManagerRecord.clear();
      // ---end  
    }


    /**
     * 回滚所有状态
     */
     public rollbackAllState(stateRecordStr:string){
       let stateData:StateData = JSON.parse(stateRecordStr) || {};
      
       //回滚帧数
       if(BattleGlobal.isStandaloneFlag){  //单机模式
        BattleData.newFrameId = stateData.frameId;
       }
       
       BattleData.executeFrameId = BattleData.handleFrameId = stateData.frameId;
       
       //回滚随机数种子
       RandomUtil.seed = stateData.randomSeed;
       RandomUtil.cumulativeCalls = 0;  // diagnostic counter resets with seed on state recovery
       RandomUtil.rngTrace = [];        // [DESYNC-TEST] reset RNG trace on state recovery
       console.log(`[SEED-INIT] source=StateRollback roomId=${User.Instance?.room?.id} userId=${User.Instance.user?.id} randomSeed=${stateData.randomSeed} frame=${stateData.frameId}`);

       //回滚全局的一些数据
       BattleGlobal.blueGameIsVictory = stateData.blueGameIsVictory;
       BattleGlobal.isGameEndFlag = stateData.isGameEndFlag;
       BattleGlobal.BlueScore = stateData.blueScore;
       BattleGlobal.RedScore = stateData.redScore;

       //回滚刷怪管理器状态
       if(stateData.spawnMonManagerRecord){
         SpawnMonManager.Instance.rollback(stateData.spawnMonManagerRecord)      
       }
       //回滚所有生物对象状态
       if(stateData.creatureManagerRecord){
         CreatureManager.Instance.rollback(stateData.creatureManagerRecord);
       }

        //游戏已结束处理
        if(BattleGlobal.isGameEndFlag){
          BattleGlobal.GameOver(BattleGlobal.blueGameIsVictory);
        }
         //console.log('回滚状态完成==========================')
    }
}