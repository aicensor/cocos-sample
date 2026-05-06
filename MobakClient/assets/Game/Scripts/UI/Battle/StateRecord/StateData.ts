import { CreatureRecord } from "./Enities/CreatureRecord";
import { CreatureManagerRecord } from "./Managers/CreatureManagerRecord";
import { SpawnMonManagerRecord } from "./SpawnMon/SpawnMonManagerRecord";

/**
 * 状态数据
 */
export class StateData{

    public frameId:number;   //帧数
    public randomSeed:number; //随机数种子
    public blueGameIsVictory:boolean = false; //蓝队游戏是否胜利
    public isGameEndFlag:boolean = false; //游戏是否结束
    public blueScore:number=0;   //蓝队成绩
    public redScore:number=0;   //红队成绩
    public spawnMonManagerRecord:SpawnMonManagerRecord;  //刷怪管理器状态记录数据
    public creatureManagerRecord:CreatureManagerRecord;   //所有生物状态记录数据
    
}