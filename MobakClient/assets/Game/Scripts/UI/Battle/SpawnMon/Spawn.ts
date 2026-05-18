import { _decorator, Component, Node, Enum, CCBoolean, Prefab, instantiate, CCInteger, Vec3, CCFloat } from 'cc';
import proto from '../../../../Proto/proto.js';
import { CharacterDefine } from '../../../Data/CharacterDefine';
import { DataManager } from '../../../Managers/DataManager';
import { PoolManager } from '../../../Managers/PoolManager';
import { MathUtil } from '../../../Utils/MathUtil';
import { EventManager } from '../../Common/Event/EventManager';
import { EventType } from '../../Common/Event/EventType';
import { Creature } from '../Enities/Creature';
import { CreatureType } from '../enums/CreatureType';
import { TeamType2 } from '../enums/TeamType2';
import { UIMinimapManager } from '../Minimap/UIMinimapManager';
import { BattleGlobal } from '../Utils/BattleGlobal';
import { SpawnMonManager } from './SpawnMonManager';
import { IStateRollback } from '../StateRecord/IStateRollback';
import { SpawnRecord } from '../StateRecord/SpawnMon/SpawnRecord';
import { DeseTypeConve } from '../Utils/DeseTypeConve';
import { Constant } from '../../../../../Scripts/Utils/Constant';
const { ccclass, property } = _decorator;
/**
 * 刷怪配置脚本
 */
@ccclass('Spawn')
export class Spawn extends Component implements IStateRollback{

    @property({
        type: CCInteger,
        range: [0, 999999999, 1],
        tooltip: '生物配置id'
    })
    public characterId:number;

    @property({
        type: Enum(TeamType2),
        tooltip: '队伍类型'
    })
    public teamType2:TeamType2;

    @property({
        type: Node,
        tooltip: '刷怪点生物节点'
    })
    public spawnPointCreatureNode:Node;

    @property({
        type: CCBoolean,
        tooltip: '是否周期刷怪'
    })
    public isSpawnPeriod:boolean;

    @property({
        type: CCFloat,
        range: [0, 999999999, 1],
        tooltip: '开始刷怪时间（秒）'
    })
    public startTime:number;

    @property({
        type: CCInteger,
        range: [0, 999999999, 1],
        tooltip: '波数'
    })
    public waveNum:number;

    @property({
        type: CCInteger,
        range: [0, 999999999, 1],
        tooltip: '刷怪周期（秒）'
    })
    public spawnPeriod:number;

    @property({
        type: [Node],
        tooltip: '寻路点节点集合'
    })
    public moveWayNodeArr:Array<Node> = [];

    @property({
      type: Prefab,
      tooltip: '死亡后节点'
  })
  public deathPrefab:Prefab;

    public idx:number=0;
    public isStartRefreshMon:boolean;  //是否开始刷怪
    public lastFrameId:number;  //上次刷怪帧数
    public lastWaveNum:number;  //上次刷怪波数
    // public templateMonster:Creature = null;  //模板生物对象
    public templateMonsterBirthPosition: Vec3 = null;  //模板生物出生位置
    public templateMonsterBirthRotation: Vec3 = null;  //模板生物出生方向
    public characterDefine:CharacterDefine;
    private characterClass:string;
    private lastSpawnMonIsAlive: boolean = false;
    private creature: Creature;

    start() {
      if (Constant.IsTestHeroMode) {
        if (!Constant.FinishLoadTestModeAssets) {
          setTimeout(() => {
            this.start();
          }, 0.5);
          return;
        }
      }
      // if(DataManager?.Instance?.characters && DataManager?.Instance?.characters[this.characterId]) {

        console.log('test hero start spawn');
        SpawnMonManager.Instance.AddSpawn(this);
        this.characterDefine = DataManager.Instance.characters[this.characterId];
        this.characterClass = this.characterDefine.Class;
        EventManager.Instance.addListener(EventType.OnSpawnInit, this.OnSpawnInit,this);
        if(this.characterClass == Constant.CharacterClass.Soldier || this.characterClass == Constant.CharacterClass.Natural){  //小兵
          this.node.active = false;
        }
      // }
    }

    /**
     * 游戏进入
     */
    private OnSpawnInit(){
      if(!this.isSpawnPeriod){ //非周期刷怪
        // [PERF Pkg-I] Was: this.RefreshMon() — fired synchronously here
        // for every non-periodic spawn at battle start, all on the same
        // OnHandlerFrame (Pkg-H captured 14 of these as one 342 ms hitch
        // at frame 20 under 4× throttle). Now queue and let
        // SpawnMonManager drain at MAX_SPAWNS_PER_FRAME per frame.
        SpawnMonManager.Instance.queueSpawn(this);
      }else{
        if(this.characterDefine.IsPool){  //对象池存储
          PoolManager.instance.preloadPool(this.node, 2, this.node.name);
        }
        this.node.active = false;
      }
    }

    /**
     * 刷新怪物
     */
    public RefreshMon(idx: number = undefined): Creature{
      let monster:Creature = null;
      if(!this.isSpawnPeriod){ //非周期刷怪
        this.node.active = true;
        monster =  BattleGlobal.CreateCreature(this.characterDefine, this.teamType2, CreatureType.Monster, this.spawnPointCreatureNode,
          undefined, undefined, idx);  
      }else{
        if (this?.characterClass == Constant.CharacterClass.Natural) {
          if (this.lastSpawnMonIsAlive) {
            return;
          }
        }
        this.node.active = false;
        let node:Node = null;
        if(this.characterDefine.IsPool){  //对象池存储
            node = PoolManager.instance.getNode(this.node, this.node.parent, false);
            
        }else{
            // node = instantiate(this.node);
            // this.node.parent.addChild(node);

            node = this.node;
        }
        let spawn = node.getComponent(Spawn);
        if(spawn){
            let spawnPointCreatureNode = spawn.spawnPointCreatureNode;
            spawn.enabled = false;
            monster = BattleGlobal.CreateCreature(this.characterDefine, this.teamType2, CreatureType.Monster, spawnPointCreatureNode,
               undefined, undefined, idx, this.templateMonsterBirthPosition ? this.templateMonsterBirthPosition : undefined, 
               this.templateMonsterBirthRotation ? this.templateMonsterBirthRotation : undefined);
            node.active = true;
            this.templateMonsterBirthPosition = monster.birthPosition;
            this.templateMonsterBirthRotation = monster.birthRotation;
        }
      }
      if(monster){  
        monster.SpawnId = this.idx;  //设置刷怪id
        //设置死亡后替换节点
        if(this.deathPrefab){
          monster.deathReplaceNode = instantiate(this.deathPrefab);
        }
        //小地图创建
        if(this.characterClass == Constant.CharacterClass.Soldier){  //小兵
          UIMinimapManager.Instance.soldierCreate(monster);
        }else if(this.characterClass == Constant.CharacterClass.Fyt){ //防御塔
          UIMinimapManager.Instance.FytCreate(monster);
        }else if(this.characterClass == Constant.CharacterClass.ShuiJin){ //水晶
          UIMinimapManager.Instance.ShuiJinCreate(monster);
        }else if(this.characterClass == Constant.CharacterClass.Boss){  //boss
          //大怪创建
          UIMinimapManager.Instance.greatMonsterCreate(monster);
          BattleGlobal.bossCreature = monster;
        } else if (this.characterClass == Constant.CharacterClass.Natural) {
          UIMinimapManager.Instance.naturalCreate(monster);
          this.lastSpawnMonIsAlive = true;
          this.creature = monster;
        }
      }
      return monster;
    }

    /**
     * 逻辑更新
     * @param frameId 
     */
    public LogicUpdate(frameId: number) {
        if(!this.isSpawnPeriod || this.lastWaveNum == this.waveNum){ //非周期刷怪或到达最大波数
            return;
        }
        if (this.creature && this.characterClass == Constant.CharacterClass.Natural) {
          if (this.creature.IsDeath) {
            this.lastSpawnMonIsAlive = false;
          }
        }
        let startFrame = MathUtil.secondToFrame(this.startTime);  
        if(this.characterClass == Constant.CharacterClass.Boss){  //boss
          //大怪更新时间
          UIMinimapManager.Instance.greatMonsterUpdateTime(frameId, startFrame, this.node);
        }
       if(startFrame == frameId){  //开始刷怪
         this.isStartRefreshMon = true;
         this.lastFrameId = frameId;
         this.lastWaveNum = 1;
          // [PERF Pkg-I] Queue instead of immediate RefreshMon — bookkeeping
          // above is intentionally still set immediately so the periodic
          // branch below doesn't re-fire this spawn next frame.
          SpawnMonManager.Instance.queueSpawn(this);
       } else if(this.isStartRefreshMon){  //周期刷怪
         let currentFrame = this.lastFrameId + MathUtil.secondToFrame(this.spawnPeriod);
         if(currentFrame == frameId){
            this.lastFrameId = frameId;
            this.lastWaveNum++;
             // [PERF Pkg-I] Same — queue not direct call.
             SpawnMonManager.Instance.queueSpawn(this);
         }
       }
    }

    public onDestroy() {
      EventManager.Instance.removeAll(this);
    }

   /**
    * 回滚状态
    */
    rollback(data:SpawnRecord):void{
      this.isStartRefreshMon = data.isStartRefreshMon;
      this.lastFrameId = data.lastFrameId;
      this.lastWaveNum = data.lastWaveNum;
      this.templateMonsterBirthPosition = DeseTypeConve.conveVec3(this.templateMonsterBirthPosition, data.templateMonsterBirthPosition);
      this.templateMonsterBirthRotation = DeseTypeConve.conveVec3(this.templateMonsterBirthRotation, data.templateMonsterBirthRotation);
    }
 
}


