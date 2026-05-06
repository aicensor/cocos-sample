import { _decorator, Component, Node, Vec3, instantiate } from 'cc';
import { CharacterDefine } from '../../../Data/CharacterDefine';
import { Creature } from '../Enities/Creature';
import { CreatureType } from '../enums/CreatureType';
import { TeamType2 } from '../enums/TeamType2';
import { CreatureManager } from '../Managers/CreatureManager';
import { IStateRollback } from '../StateRecord/IStateRollback';
import { SpawnMonManagerRecord } from '../StateRecord/SpawnMon/SpawnMonManagerRecord';
import { Spawn } from './Spawn';
const { ccclass, property } = _decorator;
/**
 * 刷怪管理器
 */
export class SpawnMonManager implements IStateRollback{

    public static Instance: SpawnMonManager = new SpawnMonManager();

    public spawns:Array<Spawn> = [];
    private idx:number=0;

    public Clear(){
        this.spawns = [];
        this.idx=0;
    }

    public AddSpawn(spawn:Spawn){
      this.idx++;
        console.log('AddSpawn='+spawn.node.name+' idx='+this.idx)
        spawn.idx = this.idx;
        this.spawns.push(spawn);
    }

    public getSpawn(idx:number):Spawn{
      for(let spawn of this.spawns){
        if(spawn.idx == idx){
            return spawn;
        }
      }
      return null;
    }


    /** 
     * 逻辑更新
     * @param frameId 
     */
    public LogicUpdate(frameId: number) {
       for(let spawn of this.spawns){
         spawn.LogicUpdate(frameId);
       }
    }

    /**
     * 回滚状态
     */
    rollback(data: SpawnMonManagerRecord): void {
      for(let spawnRecord of data.spawns){
          let spawn = this.getSpawn(spawnRecord.idx);
          if(spawn){
            spawn.rollback(spawnRecord);
          }
        }
    }   
}


